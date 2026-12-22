import { useEffect, useState, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Reorder, useDragControls } from 'framer-motion'
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  User,
  Pencil,
  Check,
  X,
  Menu,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import CleanVideo from './CleanVideo'
import ThumbImage, { preloadImages } from './ThumbImage'
import ConfirmModal from './ConfirmModal'

function isVideoUrl(url) {
  if (!url) return false
  const clean = url.split(/[?#]/)[0].toLowerCase()
  return ['.mp4', '.mov', '.webm', '.mkv', '.ogg', '.m4v', '.3gp'].some((ext) =>
    clean.endsWith(ext)
  )
}

function createEmptyRow() {
  return {
    localId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    nombre: '',
    foto_url: null,
    file: null,
    previewUrl: null,
    isVideo: false,
  }
}

function NomineeRow({
  row,
  participantes,
  onChange,
  onRemove,
  onFileError,
}) {
  const dragControls = useDragControls()
  const [focused, setFocused] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  useEffect(() => {
    if (!lightboxOpen) return
    const prevOverflow = document.body.style.overflow
    const prevTouchAction = document.body.style.touchAction
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    return () => {
      document.body.style.overflow = prevOverflow
      document.body.style.touchAction = prevTouchAction
    }
  }, [lightboxOpen])

  const query = row.nombre.trim().toLowerCase()
  const filtered = query
    ? participantes.filter((p) => p.nombre.toLowerCase().includes(query))
    : participantes

  const showDropdown = focused && filtered.length > 0
  const mediaSrc = row.previewUrl || row.foto_url
  const mediaIsVideo = row.file ? row.isVideo : isVideoUrl(row.foto_url)

  return (
    <Reorder.Item
      value={row}
      dragListener={false}
      dragControls={dragControls}
      className="relative flex items-center gap-2.5 bg-[#121215] border border-white/10 p-2.5"
    >
      {/* Manija de arrastre */}
      <button
        type="button"
        onPointerDown={(e) => dragControls.start(e)}
        aria-label="Reordenar nominado"
        className="p-1.5 text-[#A1A1AA] hover:text-[#F3D06B] cursor-grab active:cursor-grabbing touch-none shrink-0"
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Vista previa multimedia con lápiz siempre visible */}
      <div className="relative w-11 h-14 shrink-0 bg-[#1B1B20] border border-white/10">
        {mediaSrc ? (
          mediaIsVideo ? (
            <CleanVideo
              src={mediaSrc}
              compact
              className="w-full h-full object-cover"
            />
          ) : (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="w-full h-full block cursor-pointer"
              aria-label="Ver foto en pantalla completa"
            >
              <img
                src={mediaSrc}
                alt={row.nombre || 'Nominado'}
                className="w-full h-full object-cover"
              />
            </button>
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/30">
            <User className="w-4 h-4" />
          </div>
        )}

        {lightboxOpen &&
          !mediaIsVideo &&
          mediaSrc &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              onClick={() => setLightboxOpen(false)}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              onWheel={(e) => e.stopPropagation()}
              className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
            >
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Cerrar foto"
                className="absolute top-4 right-4 z-10 h-11 px-4 rounded-full bg-[#1B1B20]/85 backdrop-blur-md border border-[#D4AF37]/30 text-[#F5F5F0] text-xs font-medium tracking-[0.12em] uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4 text-[#F3D06B]" />
                <span>Cerrar</span>
              </button>
              <img
                src={mediaSrc}
                alt={row.nombre || 'Nominado'}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[85dvh] max-w-full object-contain"
              />
            </div>,
            document.body
          )}

        <label
          title="Subir o reemplazar foto o video"
          className="absolute -bottom-1.5 -right-1.5 z-10 w-6 h-6 rounded-full bg-[#1B1B20] border border-[#D4AF37]/60 text-[#F3D06B] hover:bg-[#D4AF37] hover:text-[#121215] flex items-center justify-center cursor-pointer transition-colors"
        >
          <Pencil className="w-3 h-3" />
          <input
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0] || null
              onFileError('')
              if (selected && selected.size > 50 * 1024 * 1024) {
                onFileError('El archivo no puede superar los 50 MB.')
                e.target.value = ''
                return
              }
              if (row.previewUrl) URL.revokeObjectURL(row.previewUrl)
              onChange({
                ...row,
                file: selected,
                previewUrl: selected ? URL.createObjectURL(selected) : null,
                isVideo: selected ? selected.type.startsWith('video/') : false,
              })
            }}
          />
        </label>
      </div>

      {/* Input limpio con desplegable filtrado */}
      <div className="relative flex-1 min-w-0">
        <input
          type="text"
          value={row.nombre}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          onChange={(e) => onChange({ ...row, nombre: e.target.value })}
          placeholder="Nombre del nominado"
          className="w-full bg-[#1B1B20] border border-white/15 px-3 py-2 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF37]"
        />

        {showDropdown && (
          <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-[#1B1B20] border border-white/15 shadow-2xl max-h-48 overflow-y-auto py-1">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (row.previewUrl) URL.revokeObjectURL(row.previewUrl)
                  onChange({
                    ...row,
                    nombre: p.nombre,
                    foto_url: p.foto_url || null,
                    file: null,
                    previewUrl: null,
                    isVideo: false,
                  })
                  setFocused(false)
                }}
                className="w-full text-left px-3 py-2 text-base sm:text-sm text-[#F5F5F0] hover:bg-white/10 transition-colors cursor-pointer"
              >
                {p.nombre}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Botón borrar */}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Eliminar nominado"
        className="p-2 text-[#A1A1AA] hover:text-red-400 transition-colors cursor-pointer shrink-0"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </Reorder.Item>
  )
}

export default function AdminTernas() {
  const [ternas, setTernas] = useState([])
  const [participantes, setParticipantes] = useState([])
  const [loading, setLoading] = useState(true)

  // Estado creación unificada
  const [newTitulo, setNewTitulo] = useState('')
  const [newRows, setNewRows] = useState([createEmptyRow(), createEmptyRow()])
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  // Estado edición de terna
  const [editingTernaId, setEditingTernaId] = useState(null)
  const [editTitulo, setEditTitulo] = useState('')
  const [editRows, setEditRows] = useState([])
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [confirmDeleteTernaId, setConfirmDeleteTernaId] = useState(null)

  const fetchAll = async () => {
    const [ternasRes, partRes] = await Promise.all([
      supabase
        .from('ternas')
        .select('id, titulo, orden, activa, nominados(id, nombre, foto_url, orden)')
        .order('orden', { ascending: true }),
      supabase
        .from('participantes')
        .select('id, nombre, foto_url')
        .order('nombre', { ascending: true }),
    ])

    if (!ternasRes.error && ternasRes.data) {
      const formatted = ternasRes.data.map((t) => ({
        ...t,
        nominados: (t.nominados || []).sort((a, b) => a.orden - b.orden),
      }))
      setTernas(formatted)
      preloadImages(
        formatted
          .flatMap((t) => t.nominados)
          .map((n) => n.foto_url)
          .filter((u) => u && !isVideoUrl(u))
      )
    }

    if (!partRes.error && partRes.data) {
      setParticipantes(partRes.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchAll()
  }, [])

  const uploadMedia = async (ternaId, file) => {
    if (!file) return null
    const ext = file.name.split('.').pop() || 'jpg'
    const fileName = `${ternaId}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`

    const { error } = await supabase.storage
      .from('nominados')
      .upload(fileName, file, { upsert: true })

    if (error) return null
    const { data } = supabase.storage.from('nominados').getPublicUrl(fileName)
    return data.publicUrl
  }

  const handleRemoveRow = (rows, setRows, localId) => {
    if (rows.length > 2) {
      const target = rows.find((r) => r.localId === localId)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      setRows(rows.filter((r) => r.localId !== localId))
    } else {
      setRows(
        rows.map((r) => {
          if (r.localId !== localId) return r
          if (r.previewUrl) URL.revokeObjectURL(r.previewUrl)
          return {
            ...r,
            nombre: '',
            foto_url: null,
            file: null,
            previewUrl: null,
            isVideo: false,
          }
        })
      )
    }
  }

  const handleCreateTerna = async (e) => {
    e.preventDefault()
    setCreateError('')
    if (!newTitulo.trim()) {
      setCreateError('Ingresá el título de la terna.')
      return
    }
    const validRows = newRows.filter((r) => r.nombre.trim().length > 0)
    if (validRows.length < 2) {
      setCreateError('Debés completar al menos 2 nominados.')
      return
    }
    if (creating) return
    setCreating(true)

    const nextOrden =
      ternas.length > 0 ? Math.max(...ternas.map((t) => t.orden)) + 1 : 1

    const { data: ternaData, error: ternaError } = await supabase
      .from('ternas')
      .insert({
        titulo: newTitulo.trim(),
        orden: nextOrden,
        activa: true,
      })
      .select('id')
      .single()

    if (ternaError || !ternaData) {
      setCreateError('No se pudo crear la terna.')
      setCreating(false)
      return
    }

    const nominadosPayload = await Promise.all(
      validRows.map(async (r, idx) => {
        let finalUrl = r.foto_url || null
        if (r.file) {
          const uploaded = await uploadMedia(ternaData.id, r.file)
          if (uploaded) finalUrl = uploaded
        }
        return {
          terna_id: ternaData.id,
          nombre: r.nombre.trim(),
          foto_url: finalUrl,
          orden: idx + 1,
        }
      })
    )

    await supabase.from('nominados').insert(nominadosPayload)

    newRows.forEach((r) => {
      if (r.previewUrl) URL.revokeObjectURL(r.previewUrl)
    })
    setNewTitulo('')
    setNewRows([createEmptyRow(), createEmptyRow()])
    setCreating(false)
    await fetchAll()
  }

  const startEditTerna = (terna) => {
    setEditingTernaId(terna.id)
    setEditTitulo(terna.titulo)
    setEditError('')
    const rows = (terna.nominados || []).map((n) => ({
      localId: n.id,
      id: n.id,
      nombre: n.nombre,
      foto_url: n.foto_url,
      file: null,
      previewUrl: null,
      isVideo: false,
    }))
    while (rows.length < 2) rows.push(createEmptyRow())
    setEditRows(rows)
  }

  const handleSaveEditTerna = async (e) => {
    e.preventDefault()
    setEditError('')
    if (!editTitulo.trim()) {
      setEditError('El título no puede estar vacío.')
      return
    }
    const validRows = editRows.filter((r) => r.nombre.trim().length > 0)
    if (validRows.length < 2) {
      setEditError('Debe haber al menos 2 nominados.')
      return
    }
    if (savingEdit) return
    setSavingEdit(true)

    await supabase
      .from('ternas')
      .update({ titulo: editTitulo.trim() })
      .eq('id', editingTernaId)

    await supabase.from('nominados').delete().eq('terna_id', editingTernaId)

    const payload = await Promise.all(
      validRows.map(async (r, idx) => {
        let finalUrl = r.foto_url || null
        if (r.file) {
          const uploaded = await uploadMedia(editingTernaId, r.file)
          if (uploaded) finalUrl = uploaded
        }
        return {
          terna_id: editingTernaId,
          nombre: r.nombre.trim(),
          foto_url: finalUrl,
          orden: idx + 1,
        }
      })
    )

    await supabase.from('nominados').insert(payload)

    editRows.forEach((r) => {
      if (r.previewUrl) URL.revokeObjectURL(r.previewUrl)
    })
    setEditingTernaId(null)
    setSavingEdit(false)
    await fetchAll()
  }

  const handleToggleActiva = async (terna) => {
    const nextActiva = !terna.activa
    setTernas((prev) =>
      prev.map((t) => (t.id === terna.id ? { ...t, activa: nextActiva } : t))
    )

    const { error } = await supabase
      .from('ternas')
      .update({ activa: nextActiva })
      .eq('id', terna.id)

    if (error) {
      setTernas((prev) =>
        prev.map((t) => (t.id === terna.id ? { ...t, activa: terna.activa } : t))
      )
    }
  }

  const handleReorderTernas = async (reordered) => {
    setTernas(reordered)
    await Promise.all(
      reordered.map((t, idx) =>
        supabase.from('ternas').update({ orden: idx + 1 }).eq('id', t.id)
      )
    )
  }

  const handleDeleteTerna = (id) => {
    setConfirmDeleteTernaId(id)
  }

  const confirmDeleteTerna = async () => {
    if (!confirmDeleteTernaId) return
    await supabase.from('ternas').delete().eq('id', confirmDeleteTernaId)
    setConfirmDeleteTernaId(null)
    await fetchAll()
  }

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-6 h-6 text-[#D4AF37] animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Crear nueva terna (unificado) */}
      <form
        onSubmit={handleCreateTerna}
        className="bg-[#1B1B20] border border-white/10 p-5 sm:p-6 space-y-5"
      >
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
            Título de la terna
          </label>
          <input
            type="text"
            value={newTitulo}
            onChange={(e) => setNewTitulo(e.target.value)}
            placeholder="Ej: Mejor Anécdota del Año"
            className="w-full bg-[#121215] border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div className="space-y-2.5">
          <span className="block text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            Nominados (mínimo 2)
          </span>

          <Reorder.Group
            axis="y"
            values={newRows}
            onReorder={setNewRows}
            className="space-y-2"
          >
            {newRows.map((row) => (
              <NomineeRow
                key={row.localId}
                row={row}
                participantes={participantes}
                onFileError={setCreateError}
                onChange={(updated) =>
                  setNewRows((prev) =>
                    prev.map((r) => (r.localId === row.localId ? updated : r))
                  )
                }
                onRemove={() =>
                  handleRemoveRow(newRows, setNewRows, row.localId)
                }
              />
            ))}
          </Reorder.Group>

          <button
            type="button"
            onClick={() => setNewRows((prev) => [...prev, createEmptyRow()])}
            className="px-3.5 py-2 border border-white/15 hover:border-[#D4AF37]/60 text-xs text-[#A1A1AA] hover:text-[#F3D06B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar nominado</span>
          </button>
        </div>

        {createError && <p className="text-xs text-red-400">{createError}</p>}

        <button
          type="submit"
          disabled={creating}
          className="w-full sm:w-auto px-6 py-3 bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] font-semibold text-sm uppercase tracking-wider transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {creating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Creando terna...</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>Crear terna</span>
            </>
          )}
        </button>
      </form>

      {/* Lista de ternas */}
      {ternas.length === 0 ? (
        <div className="bg-[#1B1B20] border border-white/10 p-10 text-center text-[#A1A1AA] text-sm">
          Todavía no creaste ninguna terna.
        </div>
      ) : (
        <Reorder.Group
          axis="y"
          values={ternas}
          onReorder={handleReorderTernas}
          className="space-y-6"
        >
          {ternas.map((terna) => (
            <TernaAdminItem
              key={terna.id}
              terna={terna}
              isEditing={editingTernaId === terna.id}
              editTitulo={editTitulo}
              setEditTitulo={setEditTitulo}
              editRows={editRows}
              setEditRows={setEditRows}
              editError={editError}
              setEditError={setEditError}
              savingEdit={savingEdit}
              participantes={participantes}
              onStartEdit={() => startEditTerna(terna)}
              onCancelEdit={() => setEditingTernaId(null)}
              onSaveEdit={handleSaveEditTerna}
              onToggleActiva={() => handleToggleActiva(terna)}
              onDelete={() => handleDeleteTerna(terna.id)}
              onRemoveRow={(localId) =>
                handleRemoveRow(editRows, setEditRows, localId)
              }
            />
          ))}
        </Reorder.Group>
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteTernaId)}
        title="¿Eliminar esta terna y todos sus nominados?"
        onConfirm={confirmDeleteTerna}
        onCancel={() => setConfirmDeleteTernaId(null)}
      />
    </div>
  )
}

function TernaAdminItem({
  terna,
  isEditing,
  editTitulo,
  setEditTitulo,
  editRows,
  setEditRows,
  editError,
  setEditError,
  savingEdit,
  participantes,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onToggleActiva,
  onDelete,
  onRemoveRow,
}) {
  const dragControls = useDragControls()

  return (
    <Reorder.Item
      value={terna}
      dragListener={false}
      dragControls={dragControls}
      whileDrag={{
        scale: 1.01,
        opacity: 0.95,
        zIndex: 50,
        position: 'relative',
        borderColor: 'rgba(212, 175, 55, 0.6)',
      }}
      className="bg-[#1B1B20] border border-white/10 p-5 sm:p-6 space-y-5"
    >
      {isEditing ? (
        <form onSubmit={onSaveEdit} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <input
              type="text"
              value={editTitulo}
              onChange={(e) => setEditTitulo(e.target.value)}
              className="flex-1 bg-[#121215] border border-[#D4AF37] px-3.5 py-2 text-base sm:text-sm text-[#F5F5F0] focus:outline-none"
            />
            <button
              type="button"
              onClick={onCancelEdit}
              className="p-2 text-[#A1A1AA] hover:text-[#F5F5F0] cursor-pointer"
              aria-label="Cancelar edición"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <span className="block text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              Nominados
            </span>
            <Reorder.Group
              axis="y"
              values={editRows}
              onReorder={setEditRows}
              className="space-y-2"
            >
              {editRows.map((row) => (
                <NomineeRow
                  key={row.localId}
                  row={row}
                  participantes={participantes}
                  onFileError={setEditError}
                  onChange={(updated) =>
                    setEditRows((prev) =>
                      prev.map((r) => (r.localId === row.localId ? updated : r))
                    )
                  }
                  onRemove={() => onRemoveRow(row.localId)}
                />
              ))}
            </Reorder.Group>

            <button
              type="button"
              onClick={() => setEditRows((prev) => [...prev, createEmptyRow()])}
              className="px-3.5 py-2 border border-white/15 hover:border-[#D4AF37]/60 text-xs text-[#A1A1AA] hover:text-[#F3D06B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar nominado</span>
            </button>
          </div>

          {editError && <p className="text-xs text-red-400">{editError}</p>}

          <button
            type="submit"
            disabled={savingEdit}
            className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] font-semibold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
          >
            {savingEdit ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span>Guardar cambios</span>
          </button>
        </form>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={(e) => dragControls.start(e)}
                aria-label="Reordenar terna"
                className="p-1.5 -ml-1.5 text-[#A1A1AA] hover:text-[#F3D06B] cursor-grab active:cursor-grabbing touch-none shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#F5F5F0]">
                {terna.titulo}
              </h3>
              <span
                className={`text-[11px] uppercase tracking-wider px-2 py-0.5 border ${terna.activa
                  ? 'border-[#D4AF37]/50 text-[#F3D06B] bg-[#D4AF37]/10'
                  : 'border-white/15 text-[#A1A1AA] bg-white/5'
                  }`}
              >
                {terna.activa ? 'Activa' : 'Oculta'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onStartEdit}
                className="p-2 text-[#A1A1AA] hover:text-[#F5F5F0] hover:bg-white/5 transition-colors cursor-pointer"
                title="Editar terna y nominados"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleActiva}
                className="p-2 text-[#A1A1AA] hover:text-[#F3D06B] hover:bg-white/5 transition-colors cursor-pointer"
                title={terna.activa ? 'Ocultar terna' : 'Activar terna'}
              >
                {terna.activa ? (
                  <Eye className="w-4 h-4" />
                ) : (
                  <EyeOff className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="p-2 text-[#A1A1AA] hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                title="Eliminar terna"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {terna.nominados.length > 0 && (
            <AdminNomineesCarousel nominados={terna.nominados} />
          )}
        </>
      )}
    </Reorder.Item>
  )
}

function AdminNomineesCarousel({ nominados }) {
  const scrollRef = useRef(null)
  const trackRef = useRef(null)
  const thumbRef = useRef(null)
  const dragStateRef = useRef({ active: false, startX: 0, startScroll: 0 })
  const thumbDragRef = useRef({ active: false, startX: 0, startScroll: 0 })
  const thumbWidthPctRef = useRef(100)
  const [hasOverflow, setHasOverflow] = useState(false)
  const [thumbWidthPct, setThumbWidthPct] = useState(100)

  const syncThumbPosition = useCallback(() => {
    const el = scrollRef.current
    const thumb = thumbRef.current
    if (!el || !thumb) return
    const widthPct = thumbWidthPctRef.current
    const maxScroll = el.scrollWidth - el.clientWidth
    const maxLeftPct = 100 - widthPct
    const leftPct = maxScroll > 0 ? (el.scrollLeft / maxScroll) * maxLeftPct : 0
    thumb.style.transform = `translate3d(${(leftPct / widthPct) * 100}%, 0, 0)`
  }, [])

  const updateIndicators = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const overflow = el.scrollWidth > el.clientWidth + 2
    setHasOverflow(overflow)
    if (!overflow) {
      thumbWidthPctRef.current = 100
      setThumbWidthPct(100)
      return
    }
    const widthPct = Math.max(15, (el.clientWidth / el.scrollWidth) * 100)
    thumbWidthPctRef.current = widthPct
    setThumbWidthPct(widthPct)
    syncThumbPosition()
  }, [syncThumbPosition])

  useEffect(() => {
    updateIndicators()
    const el = scrollRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateIndicators)
    observer.observe(el)
    return () => observer.disconnect()
  }, [updateIndicators, nominados.length])

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse') return
    const el = scrollRef.current
    if (!el) return
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
    }
    el.style.scrollSnapType = 'none'
    el.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || e.pointerType !== 'mouse') return
    const el = scrollRef.current
    if (!el) return
    const dx = e.clientX - dragStateRef.current.startX
    el.scrollLeft = dragStateRef.current.startScroll - dx
    syncThumbPosition()
  }

  const handlePointerUp = (e) => {
    if (e.pointerType !== 'mouse') return
    dragStateRef.current.active = false
    if (scrollRef.current) {
      scrollRef.current.style.scrollSnapType = ''
    }
  }

  const handleThumbPointerDown = (e) => {
    e.stopPropagation()
    const el = scrollRef.current
    if (!el) return
    thumbDragRef.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
    }
    el.style.scrollSnapType = 'none'
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleThumbPointerMove = (e) => {
    if (!thumbDragRef.current.active) return
    e.stopPropagation()
    const el = scrollRef.current
    const track = trackRef.current
    if (!el || !track) return
    const trackWidth = track.clientWidth
    const maxThumbPx = trackWidth * (1 - thumbWidthPctRef.current / 100)
    const maxScroll = el.scrollWidth - el.clientWidth
    if (maxThumbPx <= 0 || maxScroll <= 0) return
    const dx = e.clientX - thumbDragRef.current.startX
    const nextScroll = Math.max(
      0,
      Math.min(
        maxScroll,
        thumbDragRef.current.startScroll + (dx / maxThumbPx) * maxScroll
      )
    )
    el.scrollLeft = nextScroll
    syncThumbPosition()
  }

  const handleThumbPointerUp = (e) => {
    if (!thumbDragRef.current.active) return
    e.stopPropagation()
    thumbDragRef.current.active = false
    if (scrollRef.current) {
      scrollRef.current.style.scrollSnapType = ''
    }
  }

  return (
    <div className="space-y-2.5">
      <div
        ref={scrollRef}
        onScroll={syncThumbPosition}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-proximity select-none cursor-grab active:cursor-grabbing"
      >
        {nominados.map((nom, nomIdx) => (
          <div
            key={nom.id}
            className="w-[calc((100%-48px)/4)] min-w-[140px] shrink-0 snap-start bg-[#121215] border border-white/10"
          >
            <div className="aspect-[4/5] w-full overflow-hidden bg-[#1B1B20]">
              {nom.foto_url ? (
                isVideoUrl(nom.foto_url) ? (
                  <CleanVideo
                    src={nom.foto_url}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ThumbImage
                    src={nom.foto_url}
                    alt={nom.nombre}
                    priority={nomIdx < 6}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/30">
                  <User className="w-8 h-8" />
                </div>
              )}
            </div>
            <div className="p-2.5 text-center">
              <span className="text-xs sm:text-sm text-[#F5F5F0] truncate block">
                {nom.nombre}
              </span>
            </div>
          </div>
        ))}
      </div>

      {nominados.length > 4 && hasOverflow && (
        <div
          ref={trackRef}
          className="hidden sm:block relative h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden"
        >
          <div
            ref={thumbRef}
            onPointerDown={handleThumbPointerDown}
            onPointerMove={handleThumbPointerMove}
            onPointerUp={handleThumbPointerUp}
            onPointerCancel={handleThumbPointerUp}
            style={{
              width: `${thumbWidthPct}%`,
              willChange: 'transform',
            }}
            className="h-full rounded-full bg-[#D4AF37]/70 hover:bg-[#F3D06B] active:bg-[#F3D06B] cursor-grab active:cursor-grabbing touch-none transition-colors duration-150"
          />
        </div>
      )}
    </div>
  )
}
