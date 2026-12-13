import { useEffect, useState } from 'react'
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Loader2,
  User,
  Pencil,
  Check,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import CleanVideo from './CleanVideo'
import ThumbImage, { preloadImages } from './ThumbImage'

export default function AdminTernas() {
  const [ternas, setTernas] = useState([])
  const [loading, setLoading] = useState(true)
  const [newTitulo, setNewTitulo] = useState('')
  const [creating, setCreating] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editTitulo, setEditTitulo] = useState('')

  const [nomForms, setNomForms] = useState({})
  const [uploadingTernaId, setUploadingTernaId] = useState(null)
  const [fileError, setFileError] = useState('')

  const isVideoUrl = (url) => {
    if (!url) return false
    const clean = url.split('?')[0].toLowerCase()
    return ['.mp4', '.mov', '.webm', '.mkv', '.ogg'].some((ext) =>
      clean.endsWith(ext)
    )
  }

  const fetchTernas = async () => {
    const { data, error } = await supabase
      .from('ternas')
      .select('id, titulo, orden, activa, nominados(id, nombre, foto_url, orden)')
      .order('orden', { ascending: true })

    if (!error && data) {
      const formatted = data.map((t) => ({
        ...t,
        nominados: (t.nominados || []).sort((a, b) => a.orden - b.orden),
      }))
      setTernas(formatted)
      const imageUrls = formatted
        .flatMap((t) => t.nominados)
        .map((n) => n.foto_url)
        .filter((u) => u && !isVideoUrl(u))
      preloadImages(imageUrls)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchTernas()
  }, [])

  const handleCreateTerna = async (e) => {
    e.preventDefault()
    if (!newTitulo.trim() || creating) return
    setCreating(true)

    const nextOrden =
      ternas.length > 0 ? Math.max(...ternas.map((t) => t.orden)) + 1 : 1

    const { error } = await supabase.from('ternas').insert({
      titulo: newTitulo.trim(),
      orden: nextOrden,
      activa: true,
    })

    if (!error) {
      setNewTitulo('')
      await fetchTernas()
    }
    setCreating(false)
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

  const handleSaveEdit = async (id) => {
    if (!editTitulo.trim()) return
    await supabase
      .from('ternas')
      .update({ titulo: editTitulo.trim() })
      .eq('id', id)
    setEditingId(null)
    await fetchTernas()
  }

  const handleDeleteTerna = async (id) => {
    if (!window.confirm('¿Eliminar esta terna y todos sus nominados?')) return
    await supabase.from('ternas').delete().eq('id', id)
    await fetchTernas()
  }

  const handleAddNominado = async (e, ternaId) => {
    e.preventDefault()
    const form = nomForms[ternaId] || {}
    if (!form.nombre?.trim() || uploadingTernaId) return

    setUploadingTernaId(ternaId)
    let fotoUrl = null

    if (form.file) {
      const ext = form.file.name.split('.').pop() || 'jpg'
      const fileName = `${ternaId}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('nominados')
        .upload(fileName, form.file, { upsert: true })

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from('nominados')
          .getPublicUrl(fileName)
        fotoUrl = urlData.publicUrl
      }
    }

    const terna = ternas.find((t) => t.id === ternaId)
    const nextOrden =
      terna?.nominados?.length > 0
        ? Math.max(...terna.nominados.map((n) => n.orden)) + 1
        : 1

    await supabase.from('nominados').insert({
      terna_id: ternaId,
      nombre: form.nombre.trim(),
      foto_url: fotoUrl,
      orden: nextOrden,
    })

    setNomForms((prev) => ({ ...prev, [ternaId]: { nombre: '', file: null } }))
    setUploadingTernaId(null)
    await fetchTernas()
  }

  const handleDeleteNominado = async (id) => {
    if (!window.confirm('¿Eliminar este nominado?')) return
    await supabase.from('nominados').delete().eq('id', id)
    await fetchTernas()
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
      {/* Crear nueva terna */}
      <form
        onSubmit={handleCreateTerna}
        className="bg-[#1B1B20] border border-white/10 p-5 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={newTitulo}
          onChange={(e) => setNewTitulo(e.target.value)}
          placeholder="Título de la nueva terna (ej: Mejor Anécdota del Año)"
          className="flex-1 bg-[#121215] border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF37]"
        />
        <button
          type="submit"
          disabled={creating || !newTitulo.trim()}
          className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] font-semibold text-sm uppercase tracking-wider transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {creating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          <span>Crear terna</span>
        </button>
      </form>

      {/* Lista de ternas */}
      {ternas.length === 0 ? (
        <div className="bg-[#1B1B20] border border-white/10 p-10 text-center text-[#A1A1AA] text-sm">
          Todavía no creaste ninguna terna.
        </div>
      ) : (
        <div className="space-y-6">
          {ternas.map((terna) => {
            const form = nomForms[terna.id] || { nombre: '', file: null }
            const isUploading = uploadingTernaId === terna.id

            return (
              <div
                key={terna.id}
                className="bg-[#1B1B20] border border-white/10 p-5 sm:p-6 space-y-5"
              >
                {/* Cabecera de terna */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                  {editingId === terna.id ? (
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <input
                        type="text"
                        value={editTitulo}
                        onChange={(e) => setEditTitulo(e.target.value)}
                        className="flex-1 bg-[#121215] border border-[#D4AF37] px-3 py-1.5 text-base sm:text-sm text-[#F5F5F0] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(terna.id)}
                        className="p-2 text-[#D4AF37] hover:bg-white/5"
                        aria-label="Guardar título"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-2 text-[#A1A1AA] hover:bg-white/5"
                        aria-label="Cancelar edición"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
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
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(terna.id)
                        setEditTitulo(terna.titulo)
                      }}
                      className="p-2 text-[#A1A1AA] hover:text-[#F5F5F0] hover:bg-white/5 transition-colors cursor-pointer"
                      title="Editar título"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActiva(terna)}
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
                      onClick={() => handleDeleteTerna(terna.id)}
                      className="p-2 text-[#A1A1AA] hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                      title="Eliminar terna"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Nominados existentes */}
                {terna.nominados.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {terna.nominados.map((nom, nomIdx) => (
                      <div
                        key={nom.id}
                        className="bg-[#121215] border border-white/10 group relative"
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
                                className="w-full h-full object-cover"
                              />
                            )
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/30">
                              <User className="w-8 h-8" />
                            </div>
                          )}
                        </div>
                        <div className="p-2.5 flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm text-[#F5F5F0] truncate">
                            {nom.nombre}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteNominado(nom.id)}
                            className="text-[#A1A1AA] hover:text-red-400 p-1 shrink-0 cursor-pointer"
                            aria-label={`Eliminar ${nom.nombre}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Agregar nominado */}
                <form
                  onSubmit={(e) => handleAddNominado(e, terna.id)}
                  className="pt-3 border-t border-white/[0.06] space-y-3"
                >
                  {fileError && (
                    <p className="text-xs text-red-400">{fileError}</p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={form.nombre || ''}
                      onChange={(e) =>
                        setNomForms((prev) => ({
                          ...prev,
                          [terna.id]: { ...form, nombre: e.target.value },
                        }))
                      }
                      placeholder="Nombre del nominado"
                      className="flex-1 bg-[#121215] border border-white/15 px-3 py-2 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF37]"
                    />

                    <label className="px-3.5 py-2 bg-[#121215] border border-white/15 hover:border-[#D4AF37]/60 text-xs text-[#A1A1AA] hover:text-[#F5F5F0] flex items-center justify-center gap-2 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span className="truncate max-w-[140px]">
                        {form.file ? form.file.name : 'Subir foto o video'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={(e) => {
                          const selected = e.target.files?.[0] || null
                          setFileError('')
                          if (selected && selected.size > 50 * 1024 * 1024) {
                            setFileError('El archivo no puede superar los 50 MB.')
                            e.target.value = ''
                            return
                          }
                          if (form.previewUrl) {
                            URL.revokeObjectURL(form.previewUrl)
                          }
                          setNomForms((prev) => ({
                            ...prev,
                            [terna.id]: {
                              ...form,
                              file: selected,
                              previewUrl: selected
                                ? URL.createObjectURL(selected)
                                : null,
                            },
                          }))
                        }}
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={isUploading || !form.nombre?.trim()}
                      className="px-4 py-2 bg-white/10 hover:bg-[#D4AF37] hover:text-[#121215] text-[#F5F5F0] text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Agregar</span>
                    </button>
                  </div>

                  {form.file && (
                      <div className="relative w-24 aspect-[4/5] bg-[#121215] border border-white/10 overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setNomForms((prev) => ({
                              ...prev,
                              [terna.id]: { ...form, file: null, previewUrl: null },
                            }))
                          }
                          aria-label="Quitar archivo"
                          className="absolute top-1.5 right-1.5 z-10 w-6 h-6 bg-[#121215]/90 border border-red-500/40 text-red-400 hover:text-red-300 hover:border-red-400 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        {form.file.type.startsWith('video/') ? (
                          <CleanVideo
                            src={form.previewUrl}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={form.previewUrl}
                            alt="Vista previa"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                  )}
                    </form>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
