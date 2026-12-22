import { useEffect, useState } from 'react'
import {
  UserPlus,
  Trash2,
  Upload,
  Loader2,
  User,
  Pencil,
  Check,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import ThumbImage from './ThumbImage'
import ConfirmModal from './ConfirmModal'

export default function AdminParticipantes() {
  const [participantes, setParticipantes] = useState([])
  const [loading, setLoading] = useState(true)
  const [nombre, setNombre] = useState('')
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [saving, setSaving] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editNombre, setEditNombre] = useState('')
  const [editFile, setEditFile] = useState(null)
  const [editPreviewUrl, setEditPreviewUrl] = useState(null)
  const [updating, setUpdating] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const fetchParticipantes = async () => {
    const { data, error } = await supabase
      .from('participantes')
      .select('id, nombre, foto_url')
      .order('nombre', { ascending: true })

    if (!error && data) {
      setParticipantes(data)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchParticipantes()
  }, [])

  const uploadFoto = async (fileToUpload) => {
    if (!fileToUpload) return null
    const ext = fileToUpload.name.split('.').pop() || 'jpg'
    const fileName = `participantes/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`

    const { error } = await supabase.storage
      .from('nominados')
      .upload(fileName, fileToUpload, { upsert: true })

    if (error) return null
    const { data } = supabase.storage.from('nominados').getPublicUrl(fileName)
    return data.publicUrl
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!nombre.trim() || saving) return
    setSaving(true)

    const fotoUrl = await uploadFoto(file)
    const { data: inserted, error } = await supabase
      .from('participantes')
      .insert({
        nombre: nombre.trim(),
        foto_url: fotoUrl,
      })
      .select('id, nombre, foto_url')
      .single()

    if (!error && inserted) {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setNombre('')
      setFile(null)
      setPreviewUrl(null)
      setParticipantes((prev) =>
        [...prev, inserted].sort((a, b) => a.nombre.localeCompare(b.nombre))
      )
    }
    setSaving(false)
  }

  const startEdit = (p) => {
    setEditingId(p.id)
    setEditNombre(p.nombre)
    setEditFile(null)
    setEditPreviewUrl(null)
  }

  const handleSaveEdit = async (p) => {
    if (!editNombre.trim() || updating) return
    setUpdating(true)

    let fotoUrl = p.foto_url
    if (editFile) {
      const uploaded = await uploadFoto(editFile)
      if (uploaded) fotoUrl = uploaded
    }

    const nextNombre = editNombre.trim()
    const { error } = await supabase
      .from('participantes')
      .update({ nombre: nextNombre, foto_url: fotoUrl })
      .eq('id', p.id)

    if (!error) {
      setParticipantes((prev) =>
        prev
          .map((item) =>
            item.id === p.id
              ? { ...item, nombre: nextNombre, foto_url: fotoUrl }
              : item
          )
          .sort((a, b) => a.nombre.localeCompare(b.nombre))
      )
    }

    if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl)
    setEditingId(null)
    setEditFile(null)
    setEditPreviewUrl(null)
    setUpdating(false)
  }

  const handleDelete = async (p) => {
    setConfirmDelete(p)
  }

  const confirmDeleteParticipante = async () => {
    if (!confirmDelete) return
    const targetId = confirmDelete.id
    const { error } = await supabase
      .from('participantes')
      .delete()
      .eq('id', targetId)
    if (!error) {
      setParticipantes((prev) => prev.filter((item) => item.id !== targetId))
    }
    setConfirmDelete(null)
  }

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-6 h-6 text-[#D4AF37] animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Crear participante */}
      <form
        onSubmit={handleCreate}
        className="bg-[#1B1B20] border border-white/10 p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre del participante (ej: Tío Carlos)"
            className="flex-1 bg-[#121215] border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF37]"
          />

          <label className="px-4 py-2.5 bg-[#121215] border border-white/15 hover:border-[#D4AF37]/60 text-xs text-[#A1A1AA] hover:text-[#F5F5F0] flex items-center justify-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="truncate max-w-[140px]">
              {file ? file.name : 'Foto por defecto'}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const selected = e.target.files?.[0] || null
                if (previewUrl) URL.revokeObjectURL(previewUrl)
                setFile(selected)
                setPreviewUrl(selected ? URL.createObjectURL(selected) : null)
              }}
            />
          </label>

          <button
            type="submit"
            disabled={saving || !nombre.trim()}
            className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] font-semibold text-sm uppercase tracking-wider transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Subiendo...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Agregar</span>
              </>
            )}
          </button>
        </div>

        {previewUrl && (
          <div className="relative w-20 aspect-[4/5] bg-[#121215] border border-white/10 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(previewUrl)
                setFile(null)
                setPreviewUrl(null)
              }}
              aria-label="Quitar foto"
              className="absolute top-1 right-1 z-10 w-5 h-5 bg-[#121215]/90 border border-red-500/40 text-red-400 flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
            <img
              src={previewUrl}
              alt="Vista previa"
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </form>

      {/* Lista de participantes */}
      {participantes.length === 0 ? (
        <div className="bg-[#1B1B20] border border-white/10 p-10 text-center text-[#A1A1AA] text-sm">
          Todavía no hay participantes cargados.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {participantes.map((p, idx) => {
            const isEditing = editingId === p.id
            const activePreview = isEditing ? editPreviewUrl || p.foto_url : p.foto_url

            return (
              <div
                key={p.id}
                className="bg-[#1B1B20] border border-white/10 flex flex-col"
              >
                <div className="relative aspect-[4/5] w-full bg-[#121215] overflow-hidden">
                  {activePreview ? (
                    <ThumbImage
                      src={activePreview}
                      alt={p.nombre}
                      priority={idx < 6}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/30">
                      <User className="w-10 h-10" />
                    </div>
                  )}

                  {isEditing && (
                    <label
                      className="absolute bottom-2 right-2 z-10 w-8 h-8 rounded-full bg-[#121215]/90 border border-[#D4AF37]/60 text-[#F3D06B] flex items-center justify-center cursor-pointer"
                      title="Cambiar foto"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const selected = e.target.files?.[0] || null
                          if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl)
                          setEditFile(selected)
                          setEditPreviewUrl(
                            selected ? URL.createObjectURL(selected) : null
                          )
                        }}
                      />
                    </label>
                  )}
                </div>

                <div className="p-3 flex items-center justify-between gap-2">
                  {isEditing ? (
                    <div className="flex items-center gap-1 w-full">
                      <input
                        type="text"
                        value={editNombre}
                        onChange={(e) => setEditNombre(e.target.value)}
                        className="flex-1 min-w-0 bg-[#121215] border border-[#D4AF37] px-2 py-1 text-base sm:text-xs text-[#F5F5F0] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(p)}
                        disabled={updating}
                        className="p-1.5 text-[#D4AF37] hover:bg-white/5 cursor-pointer disabled:opacity-50"
                        aria-label="Guardar"
                      >
                        {updating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 text-[#A1A1AA] hover:bg-white/5 cursor-pointer"
                        aria-label="Cancelar"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-[#F5F5F0] truncate">
                        {p.nombre}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="p-1.5 text-[#A1A1AA] hover:text-[#F5F5F0] cursor-pointer"
                          aria-label={`Editar ${p.nombre}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-1.5 text-[#A1A1AA] hover:text-red-400 cursor-pointer"
                          aria-label={`Eliminar ${p.nombre}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={
          confirmDelete
            ? `¿Eliminar a ${confirmDelete.nombre} de Participantes?`
            : ''
        }
        onConfirm={confirmDeleteParticipante}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
