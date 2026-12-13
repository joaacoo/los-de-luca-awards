import { useEffect, useState } from 'react'
import {
  UserPlus,
  Copy,
  Check,
  MessageCircle,
  Trash2,
  Loader2,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import ConfirmModal from './ConfirmModal'

export default function AdminFamiliares() {
  const [familiares, setFamiliares] = useState([])
  const [loading, setLoading] = useState(true)
  const [nombre, setNombre] = useState('')
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const fetchFamiliares = async () => {
    const { data, error } = await supabase
      .from('familiares')
      .select('id, nombre, token, ya_voto, created_at')
      .order('created_at', { ascending: true })

    if (!error && data) {
      setFamiliares(data)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchFamiliares()
  }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!nombre.trim() || creating) return
    setCreating(true)

    const { error } = await supabase
      .from('familiares')
      .insert({ nombre: nombre.trim() })

    if (!error) {
      setNombre('')
      await fetchFamiliares()
    }
    setCreating(false)
  }

  const handleDelete = (id, famNombre) => {
    setConfirmDelete({ id, nombre: famNombre })
  }

  const confirmDeleteFamiliar = async () => {
    if (!confirmDelete) return
    await supabase.from('familiares').delete().eq('id', confirmDelete.id)
    setConfirmDelete(null)
    await fetchFamiliares()
  }

  const getInviteLink = (token) => `${window.location.origin}/?t=${token}`

  const handleCopy = async (fam) => {
    const link = getInviteLink(fam.token)
    await navigator.clipboard.writeText(link)
    setCopiedId(fam.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleWhatsApp = (fam) => {
    const link = getInviteLink(fam.token)
    const msg = `¡Hola ${fam.nombre}! Estás invitado/a a votar en Los De Luca Awards. Entrá con tu link personal: ${link}`
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    )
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
      {/* Agregar familiar */}
      <form
        onSubmit={handleAdd}
        className="bg-[#1B1B20] border border-white/10 p-5 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre del familiar (ej: Tía Marta)"
          className="flex-1 bg-[#121215] border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF37]"
        />
        <button
          type="submit"
          disabled={creating || !nombre.trim()}
          className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] font-semibold text-sm uppercase tracking-wider transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {creating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          <span>Agregar familiar</span>
        </button>
      </form>

      {/* Lista de familiares */}
      {familiares.length === 0 ? (
        <div className="bg-[#1B1B20] border border-white/10 p-10 text-center text-[#A1A1AA] text-sm">
          Todavía no hay familiares cargados.
        </div>
      ) : (
        <div className="bg-[#1B1B20] border border-white/10 divide-y divide-white/[0.06]">
          {familiares.map((fam) => {
            const isCopied = copiedId === fam.id
            return (
              <div
                key={fam.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-medium text-[#F5F5F0] truncate">
                    {fam.nombre}
                  </span>
                  <span
                    className={`text-[11px] uppercase tracking-wider px-2.5 py-0.5 border shrink-0 ${
                      fam.ya_voto
                        ? 'border-[#D4AF37]/50 text-[#F3D06B] bg-[#D4AF37]/10'
                        : 'border-white/15 text-[#A1A1AA] bg-white/5'
                    }`}
                  >
                    {fam.ya_voto ? 'Ya votó' : 'Pendiente'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(fam)}
                    className="px-3 py-1.5 bg-[#121215] border border-white/15 hover:border-[#D4AF37]/60 text-xs text-[#F5F5F0] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#F3D06B]" />
                        <span className="text-[#F3D06B]">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Copiar link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleWhatsApp(fam)}
                    className="px-3 py-1.5 bg-[#121215] border border-white/15 hover:border-[#D4AF37]/60 text-xs text-[#F5F5F0] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Enviar por WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(fam.id, fam.nombre)}
                    className="p-1.5 text-[#A1A1AA] hover:text-red-400 transition-colors cursor-pointer"
                    aria-label={`Eliminar ${fam.nombre}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
            ? `¿Eliminar a ${confirmDelete.nombre} y sus votos?`
            : ''
        }
        onConfirm={confirmDeleteFamiliar}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
