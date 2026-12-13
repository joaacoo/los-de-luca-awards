-- ============================================================================
-- LOS DE LUCA AWARDS - Esquema de Base de Datos, RLS, RPCs y Storage
-- ============================================================================

-- Habilitar extensión pgcrypto para generar tokens seguros
create extension if not exists pgcrypto with schema extensions;

-- 1. TABLAS
-- ----------------------------------------------------------------------------
create table if not exists public.participantes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  foto_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.familiares (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  token text unique not null default encode(extensions.gen_random_bytes(24), 'hex'),
  ya_voto boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.ternas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  orden integer not null default 0,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.nominados (
  id uuid primary key default gen_random_uuid(),
  terna_id uuid not null references public.ternas(id) on delete cascade,
  nombre text not null,
  foto_url text,
  orden integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.votos (
  id uuid primary key default gen_random_uuid(),
  familiar_id uuid not null references public.familiares(id) on delete cascade,
  terna_id uuid not null references public.ternas(id) on delete cascade,
  nominado_id uuid not null references public.nominados(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint votos_familiar_terna_unique unique (familiar_id, terna_id)
);

-- Índices para rendimiento
create index if not exists idx_nominados_terna_id on public.nominados(terna_id);
create index if not exists idx_votos_terna_id on public.votos(terna_id);
create index if not exists idx_votos_nominado_id on public.votos(nominado_id);
create index if not exists idx_votos_familiar_id on public.votos(familiar_id);

-- 2. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.participantes enable row level security;
alter table public.familiares enable row level security;

-- PARTICIPANTES: Solo administradores autenticados.
create policy "Admin puede ver participantes"
  on public.participantes for select
  to authenticated
  using (true);

create policy "Admin puede crear participantes"
  on public.participantes for insert
  to authenticated
  with check (true);

create policy "Admin puede actualizar participantes"
  on public.participantes for update
  to authenticated
  using (true)
  with check (true);

create policy "Admin puede eliminar participantes"
  on public.participantes for delete
  to authenticated
  using (true);
alter table public.ternas enable row level security;
alter table public.nominados enable row level security;
alter table public.votos enable row level security;

-- FAMILIARES: Sin lectura pública. Solo administradores autenticados.
create policy "Admin puede ver familiares"
  on public.familiares for select
  to authenticated
  using (true);

create policy "Admin puede crear familiares"
  on public.familiares for insert
  to authenticated
  with check (true);

create policy "Admin puede actualizar familiares"
  on public.familiares for update
  to authenticated
  using (true)
  with check (true);

create policy "Admin puede eliminar familiares"
  on public.familiares for delete
  to authenticated
  using (true);

-- TERNAS: Lectura pública solo de ternas activas. Admin CRUD completo.
create policy "Publico puede ver ternas activas"
  on public.ternas for select
  to anon
  using (activa = true);

create policy "Admin puede ver todas las ternas"
  on public.ternas for select
  to authenticated
  using (true);

create policy "Admin puede crear ternas"
  on public.ternas for insert
  to authenticated
  with check (true);

create policy "Admin puede actualizar ternas"
  on public.ternas for update
  to authenticated
  using (true)
  with check (true);

create policy "Admin puede eliminar ternas"
  on public.ternas for delete
  to authenticated
  using (true);

-- NOMINADOS: Lectura pública solo de nominados en ternas activas. Admin CRUD completo.
create policy "Publico puede ver nominados de ternas activas"
  on public.nominados for select
  to anon
  using (
    exists (
      select 1 from public.ternas t
      where t.id = nominados.terna_id and t.activa = true
    )
  );

create policy "Admin puede ver todos los nominados"
  on public.nominados for select
  to authenticated
  using (true);

create policy "Admin puede crear nominados"
  on public.nominados for insert
  to authenticated
  with check (true);

create policy "Admin puede actualizar nominados"
  on public.nominados for update
  to authenticated
  using (true)
  with check (true);

create policy "Admin puede eliminar nominados"
  on public.nominados for delete
  to authenticated
  using (true);

-- VOTOS: Sin lectura ni escritura pública directa. Solo lectura para Admin.
create policy "Admin puede ver votos"
  on public.votos for select
  to authenticated
  using (true);

-- 3. FUNCIONES RPC SEGURAS (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

-- Valida el token y devuelve únicamente los datos del familiar y sus propios votos
create or replace function public.obtener_votante_por_token(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_familiar record;
  v_votos jsonb;
begin
  if p_token is null or length(trim(p_token)) = 0 then
    return null;
  end if;

  select id, nombre, ya_voto
  into v_familiar
  from public.familiares
  where token = trim(p_token);

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'terna_id', v.terna_id,
        'nominado_id', v.nominado_id
      )
    ),
    '[]'::jsonb
  )
  into v_votos
  from public.votos v
  where v.familiar_id = v_familiar.id;

  return jsonb_build_object(
    'id', v_familiar.id,
    'nombre', v_familiar.nombre,
    'ya_voto', v_familiar.ya_voto,
    'votos', v_votos
  );
end;
$$;

-- Registra todos los votos de forma atómica y bloquea futuros votos
create or replace function public.registrar_votos(p_token text, p_votos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_familiar record;
  v_item jsonb;
  v_terna_id uuid;
  v_nominado_id uuid;
  v_count integer;
begin
  if p_token is null or length(trim(p_token)) = 0 then
    raise exception 'Token inválido';
  end if;

  -- Bloquear fila del familiar para evitar condiciones de carrera
  select id, nombre, ya_voto
  into v_familiar
  from public.familiares
  where token = trim(p_token)
  for update;

  if not found then
    raise exception 'Invitación no encontrada';
  end if;

  if v_familiar.ya_voto then
    raise exception 'Ya registraste tus votos anteriormente';
  end if;

  if p_votos is null or jsonb_typeof(p_votos) <> 'array' or jsonb_array_length(p_votos) = 0 then
    raise exception 'Debés seleccionar al menos una terna para votar';
  end if;

  for v_item in select * from jsonb_array_elements(p_votos)
  loop
    v_terna_id := (v_item->>'terna_id')::uuid;
    v_nominado_id := (v_item->>'nominado_id')::uuid;

    -- Verificar que el nominado pertenezca a la terna y la terna esté activa
    select count(*)
    into v_count
    from public.nominados n
    join public.ternas t on t.id = n.terna_id
    where n.id = v_nominado_id
      and n.terna_id = v_terna_id
      and t.activa = true;

    if v_count = 0 then
      raise exception 'Selección inválida para una de las ternas';
    end if;

    insert into public.votos (familiar_id, terna_id, nominado_id)
    values (v_familiar.id, v_terna_id, v_nominado_id);
  end loop;

  update public.familiares
  set ya_voto = true
  where id = v_familiar.id;

  return jsonb_build_object(
    'ok', true,
    'nombre', v_familiar.nombre
  );
end;
$$;

-- Permisos de ejecución para RPCs
grant execute on function public.obtener_votante_por_token(text) to anon, authenticated;
grant execute on function public.registrar_votos(text, jsonb) to anon, authenticated;

-- 4. STORAGE (Bucket público para fotos de nominados)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('nominados', 'nominados', true)
on conflict (id) do nothing;

create policy "Lectura publica de fotos de nominados"
  on storage.objects for select
  to public
  using (bucket_id = 'nominados');

create policy "Admin puede subir fotos de nominados"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'nominados');

create policy "Admin puede actualizar fotos de nominados"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'nominados')
  with check (bucket_id = 'nominados');

create policy "Admin puede eliminar fotos de nominados"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'nominados');

-- 5. REALTIME (Para tablero de resultados en vivo)
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.votos;
alter publication supabase_realtime add table public.familiares;
