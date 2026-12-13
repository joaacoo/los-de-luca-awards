import { useEffect, useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Send, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import Hero from '../components/Hero'
import TernaCard from '../components/TernaCard'
import InvalidInvite from '../components/InvalidInvite'
import VoteSuccess from '../components/VoteSuccess'

export default function Home() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('t')?.trim() || ''

  const isAnimatingRef = useRef(false)
  const touchStartXRef = useRef(null)
  const touchStartYRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [votante, setVotante] = useState(null)
  const [ternas, setTernas] = useState([])
  const [selections, setSelections] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0)

  useEffect(() => {
    let active = true

    async function loadData() {
      if (!token) {
        if (active) setLoading(false)
        return
      }

      setLoading(true)
      setErrorMsg('')

      const [votanteRes, ternasRes] = await Promise.all([
        supabase.rpc('obtener_votante_por_token', { p_token: token }),
        supabase
          .from('ternas')
          .select('id, titulo, orden, nominados(id, nombre, foto_url, orden)')
          .eq('activa', true)
          .order('orden', { ascending: true }),
      ])

      if (!active) return

      if (votanteRes.error || !votanteRes.data) {
        setVotante(null)
        setLoading(false)
        return
      }

      const votanteData = votanteRes.data
      setVotante(votanteData)

      const ternasList = (ternasRes.data || []).map((t) => ({
        ...t,
        nominados: (t.nominados || []).sort((a, b) => a.orden - b.orden),
      }))
      setTernas(ternasList)

      if (votanteData.ya_voto && Array.isArray(votanteData.votos)) {
        const prev = {}
        votanteData.votos.forEach((v) => {
          prev[v.terna_id] = v.nominado_id
        })
        setSelections(prev)
      }

      setLoading(false)
    }

    loadData()
    return () => {
      active = false
    }
  }, [token])

  const handleSelect = (ternaId, nominadoId) => {
    setSelections((prev) => ({ ...prev, [ternaId]: nominadoId }))
    setErrorMsg('')
  }

  const totalSections = 1 + ternas.length

  const goToSection = (index) => {
    const clamped = Math.max(0, Math.min(index, totalSections - 1))
    if (clamped === currentSectionIndex || isAnimatingRef.current) return
    isAnimatingRef.current = true
    setCurrentSectionIndex(clamped)
    setTimeout(() => {
      isAnimatingRef.current = false
    }, 850)
  }

  const handleWheel = (e) => {
    if (isAnimatingRef.current || Math.abs(e.deltaY) < 20) return
    if (e.deltaY > 0) {
      goToSection(currentSectionIndex + 1)
    } else {
      goToSection(currentSectionIndex - 1)
    }
  }

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX
    touchStartYRef.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e) => {
    if (
      touchStartXRef.current === null ||
      touchStartYRef.current === null ||
      isAnimatingRef.current
    ) {
      return
    }
    const deltaX = touchStartXRef.current - e.changedTouches[0].clientX
    const deltaY = touchStartYRef.current - e.changedTouches[0].clientY
    touchStartXRef.current = null
    touchStartYRef.current = null

    if (
      Math.abs(deltaY) > 55 &&
      Math.abs(deltaY) > Math.abs(deltaX) * 1.5
    ) {
      if (deltaY > 0) {
        goToSection(currentSectionIndex + 1)
      } else {
        goToSection(currentSectionIndex - 1)
      }
    }
  }

  const handleSubmit = async () => {
    if (submitting) return
    const totalTernas = ternas.length
    const votedCount = Object.keys(selections).length

    if (votedCount < totalTernas) {
      setErrorMsg(
        `Te falta elegir en ${totalTernas - votedCount} ${totalTernas - votedCount === 1 ? 'terna' : 'ternas'
        } antes de enviar.`
      )
      return
    }

    setSubmitting(true)
    setErrorMsg('')

    const payload = Object.entries(selections).map(([terna_id, nominado_id]) => ({
      terna_id,
      nominado_id,
    }))

    const { error } = await supabase.rpc('registrar_votos', {
      p_token: token,
      p_votos: payload,
    })

    if (error) {
      setErrorMsg(error.message || 'Ocurrió un error al guardar tus votos.')
      setSubmitting(false)
      return
    }

    setVotante((prev) => ({ ...prev, ya_voto: true }))
    setSubmitting(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#121215] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#D4AF37] animate-spin" />
      </div>
    )
  }

  if (!votante) {
    return <InvalidInvite />
  }

  if (votante.ya_voto) {
    return (
      <VoteSuccess
        nombre={votante.nombre}
        ternas={ternas}
        selections={selections}
      />
    )
  }

  const votedCount = ternas.filter((t) => Boolean(selections[t.id])).length
  const missingCount = ternas.length - votedCount
  const allVoted = ternas.length > 0 && missingCount === 0
  const progressPct = ternas.length > 0 ? (votedCount / ternas.length) * 100 : 0

  const showHeader = currentSectionIndex > 0

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="h-[100dvh] overflow-hidden bg-[#121215] text-[#F5F5F0]"
    >
      {/* Barra de progreso fija arriba (visible solo al scrollear) */}
      {ternas.length > 0 && (
        <header
          className={`fixed top-0 inset-x-0 z-40 bg-[#121215]/95 backdrop-blur-sm border-b border-white/[0.08] transition-all duration-300 ${showHeader
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-full pointer-events-none'
            }`}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between text-sm sm:text-base font-semibold tracking-wider uppercase">
            <span className="font-sans text-[#F3D06B] tracking-[0.14em]">
              Los De Luca Awards
            </span>
            <span className="text-[#A1A1AA]">
              {votedCount} de {ternas.length} ternas
            </span>
          </div>
          <div className="h-[2px] w-full bg-white/10">
            <div
              className="h-full bg-[#D4AF37] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>
      )}

      <motion.div
        animate={{ y: `-${currentSectionIndex * 100}dvh` }}
        transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
        className="will-change-transform"
      >
        {/* Paso 1: Portada de Bienvenida */}
        <Hero
          nombre={votante.nombre}
          onScrollToFirst={() => {
            if (ternas.length > 0) goToSection(1)
          }}
        />

      {/* Paso 2: Votación por Ternas */}
      <main>
        {ternas.length === 0 ? (
          <div className="py-24 text-center text-[#A1A1AA] px-6">
            Todavía no hay ternas activas para votar.
          </div>
        ) : (
          ternas.map((terna, index) => {
            const isLast = index === ternas.length - 1
            return (
              <TernaCard
                key={terna.id}
                terna={terna}
                selectedNominadoId={selections[terna.id]}
                onSelect={handleSelect}
                hasNext={!isLast}
                onNext={() => goToSection(index + 2)}
                footerContent={
                  isLast ? (
                    <div className="max-w-md mx-auto text-center">
                      {errorMsg && (
                        <div className="mb-3 p-3 bg-red-950/90 border border-red-500/40 text-red-200 text-xs flex items-center justify-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!allVoted || submitting}
                        className={`w-full px-8 py-4 font-semibold tracking-wider uppercase text-sm transition-colors inline-flex items-center justify-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D06B] ${allVoted
                          ? 'bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] cursor-pointer'
                          : 'bg-white/10 text-[#A1A1AA] cursor-not-allowed'
                          }`}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Registrando votos...</span>
                          </>
                        ) : allVoted ? (
                          <>
                            <Send className="w-4 h-4" />
                            <span>Enviar mis votos</span>
                          </>
                        ) : (
                          <span>
                            Falta votar {missingCount}{' '}
                            {missingCount === 1 ? 'terna' : 'ternas'}
                          </span>
                        )}
                      </button>
                    </div>
                  ) : null
                }
              />
            )
          })
        )}
      </main>
      </motion.div>
    </div>
  )
}
