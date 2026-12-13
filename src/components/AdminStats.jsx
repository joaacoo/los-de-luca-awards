import { useEffect, useState, useCallback } from 'react'
import { Loader2, Users, Vote, CheckCircle2, User } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AdminStats() {
  const [loading, setLoading] = useState(true)
  const [ternas, setTernas] = useState([])
  const [votos, setVotos] = useState([])
  const [familiares, setFamiliares] = useState([])
  const [selectedFamiliarId, setSelectedFamiliarId] = useState('all')

  const fetchAll = useCallback(async () => {
    const [ternasRes, votosRes, famRes] = await Promise.all([
      supabase
        .from('ternas')
        .select('id, titulo, orden, nominados(id, nombre, foto_url, orden)')
        .order('orden', { ascending: true }),
      supabase.from('votos').select('id, terna_id, nominado_id, familiar_id'),
      supabase
        .from('familiares')
        .select('id, nombre, ya_voto')
        .order('nombre', { ascending: true }),
    ])

    if (ternasRes.data) {
      setTernas(
        ternasRes.data.map((t) => ({
          ...t,
          nominados: (t.nominados || []).sort((a, b) => a.orden - b.orden),
        }))
      )
    }
    if (votosRes.data) setVotos(votosRes.data)
    if (famRes.data) setFamiliares(famRes.data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchAll()

    const channel = supabase
      .channel('admin-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'votos' },
        () => fetchAll()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'familiares' },
        () => fetchAll()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchAll])

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-6 h-6 text-[#D4AF37] animate-spin" />
      </div>
    )
  }

  const votaron = familiares.filter((f) => f.ya_voto)
  const selectedFamiliar = votaron.find((f) => f.id === selectedFamiliarId)

  return (
    <div className="space-y-8">
      {/* Filtro por familiar */}
      <div className="bg-[#141417] border border-white/10 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label
          htmlFor="stats-filter"
          className="text-xs uppercase tracking-wider text-[#A1A1AA]"
        >
          Vista de resultados
        </label>
        <select
          id="stats-filter"
          value={selectedFamiliarId}
          onChange={(e) => setSelectedFamiliarId(e.target.value)}
          className="bg-[#09090B] border border-white/15 px-3.5 py-2 text-sm text-[#F5F5F0] focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="all">Resumen General</option>
          {votaron.map((f) => (
            <option key={f.id} value={f.id}>
              Boleta de {f.nombre}
            </option>
          ))}
        </select>
      </div>

      {selectedFamiliar ? (
        <div className="bg-[#141417] border border-white/10 divide-y divide-white/[0.06]">
          <div className="px-6 py-4 border-b border-white/10">
            <h3 className="font-serif text-xl font-semibold text-[#F3D06B]">
              Boleta de {selectedFamiliar.nombre}
            </h3>
          </div>
          {ternas.map((terna) => {
            const voto = votos.find(
              (v) =>
                v.familiar_id === selectedFamiliar.id &&
                v.terna_id === terna.id
            )
            const nominado = (terna.nominados || []).find(
              (n) => n.id === voto?.nominado_id
            )
            return (
              <div
                key={terna.id}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    {terna.titulo}
                  </p>
                  <p className="text-base font-medium text-[#F5F5F0] truncate">
                    {nominado ? nominado.nombre : 'Sin voto registrado'}
                  </p>
                </div>
                {nominado && (
                  <div className="w-11 h-14 shrink-0 bg-[#09090B] border border-white/10 overflow-hidden">
                    {nominado.foto_url ? (
                      <img
                        src={nominado.foto_url}
                        alt={nominado.nombre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/40">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <>
          {/* Métricas generales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#141417] border border-white/10 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
            <Vote className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">
              Total de votos emitidos
            </p>
            <p className="font-serif text-3xl font-semibold text-[#F5F5F0]">
              {votos.length}
            </p>
          </div>
        </div>

        <div className="bg-[#141417] border border-white/10 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">
              Participación familiar
            </p>
            <p className="font-serif text-3xl font-semibold text-[#F5F5F0]">
              {votaron.length} / {familiares.length}
            </p>
          </div>
        </div>
      </div>

      {/* Resultados por terna */}
      <div className="space-y-6">
        {ternas.map((terna) => {
          const ternaVotos = votos.filter((v) => v.terna_id === terna.id)
          const totalTerna = ternaVotos.length

          return (
            <div
              key={terna.id}
              className="bg-[#141417] border border-white/10 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#F5F5F0]">
                  {terna.titulo}
                </h3>
                <span className="text-xs text-[#A1A1AA]">
                  {totalTerna} {totalTerna === 1 ? 'voto' : 'votos'}
                </span>
              </div>

              <div className="space-y-3.5">
                {terna.nominados.map((nom) => {
                  const count = ternaVotos.filter(
                    (v) => v.nominado_id === nom.id
                  ).length
                  const pct =
                    totalTerna > 0 ? Math.round((count / totalTerna) * 100) : 0

                  return (
                    <div key={nom.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#F5F5F0] font-medium">
                          {nom.nombre}
                        </span>
                        <span className="text-[#F3D06B] tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#09090B] overflow-hidden">
                        <div
                          className="h-full bg-[#D4AF37] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Quiénes ya votaron */}
      <div className="bg-[#141417] border border-white/10 p-5 sm:p-6">
        <h3 className="font-serif text-xl font-semibold text-[#F5F5F0] mb-4">
          Familiares que ya votaron
        </h3>
        {votaron.length === 0 ? (
          <p className="text-sm text-[#A1A1AA]">
            Ningún familiar votó todavía.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {votaron.map((f) => (
              <span
                key={f.id}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#09090B] border border-[#D4AF37]/40 text-xs text-[#F3D06B]"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {f.nombre}
              </span>
            ))}
          </div>
        )}
      </div>
        </>
      )}
    </div>
  )
}
