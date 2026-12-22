import { useCallback, useEffect, useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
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
  const [navMenuOpen, setNavMenuOpen] = useState(false)
  const [showNavHint, setShowNavHint] = useState(true)
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false)
  const navMenuRef = useRef(null)

  const dismissNavHint = () => {
    setShowNavHint(false)
  }

  useEffect(() => {
    if (!showNavHint || currentSectionIndex === 0) return
    const timer = setTimeout(dismissNavHint, 10000)
    const onPointerDown = () => dismissNavHint()
    window.addEventListener('pointerdown', onPointerDown, { once: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [showNavHint, currentSectionIndex])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navMenuRef.current && !navMenuRef.current.contains(e.target)) {
        setNavMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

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
      } else if (!votanteData.ya_voto && typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem(`losdeluca_draft_${token}`)
          if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed && typeof parsed === 'object') {
              const valid = {}
              ternasList.forEach((t) => {
                const nomId = parsed[t.id]
                if (nomId && (t.nominados || []).some((n) => n.id === nomId)) {
                  valid[t.id] = nomId
                }
              })
              if (Object.keys(valid).length > 0) {
                setSelections(valid)
                setHasRestoredDraft(true)
                const firstPendingIdx = ternasList.findIndex(
                  (t) => !valid[t.id]
                )
                if (firstPendingIdx >= 0) {
                  setCurrentSectionIndex(firstPendingIdx + 1)
                } else if (ternasList.length > 0) {
                  setCurrentSectionIndex(ternasList.length)
                }
              }
            }
          }
        } catch {
          // Ignorar borrador corrupto
        }
      }

      setLoading(false)
    }

    loadData()
    return () => {
      active = false
    }
  }, [token])

  const handleSelect = useCallback((ternaId, nominadoId) => {
    setSelections((prev) => {
      const next = { ...prev, [ternaId]: nominadoId }
      if (token && typeof window !== 'undefined') {
        localStorage.setItem(`losdeluca_draft_${token}`, JSON.stringify(next))
      }
      return next
    })
    setErrorMsg('')
  }, [token])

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

    if (typeof window !== 'undefined' && token) {
      localStorage.removeItem(`losdeluca_draft_${token}`)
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
            <div ref={navMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  dismissNavHint()
                  setNavMenuOpen((o) => !o)
                }}
                className="text-[#A1A1AA] hover:text-[#F3D06B] transition-colors cursor-pointer py-1 px-2 -mr-2 rounded-lg"
              >
                {votedCount} de {ternas.length} ternas
              </button>

              <AnimatePresence>
                {showNavHint && !navMenuOpen && showHeader && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                    className="absolute right-0 top-full mt-2.5 w-max max-w-[calc(100vw-2rem)] text-center px-3 py-2 bg-[#1B1B20]/95 backdrop-blur-xl border border-[#D4AF37]/40 rounded-xl shadow-xl z-50 text-[11px] font-normal normal-case tracking-normal text-[#F5F5F0]"
                  >
                    <div className="absolute -top-1.5 right-5 w-3 h-3 rotate-45 bg-[#1B1B20] border-l border-t border-[#D4AF37]/40" />
                    {hasRestoredDraft
                      ? 'Seguí en la terna que lo dejaste'
                      : 'Tocá acá para saltar entre ternas'}
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {navMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: -6 }}
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 28,
                      mass: 0.8,
                    }}
                    style={{ transformOrigin: 'top right' }}
                    className="absolute right-0 top-full mt-2 w-48 sm:w-52 p-2.5 bg-[#1B1B20]/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl z-50"
                  >
                    <motion.div
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: {},
                        visible: {
                          transition: { staggerChildren: 0.015 },
                        },
                      }}
                      className="grid grid-cols-5 gap-1.5"
                    >
                      {ternas.map((t, idx) => {
                        const isCurrent = idx === currentSectionIndex - 1
                        const isVoted = Boolean(selections[t.id])
                        return (
                          <motion.button
                            key={t.id}
                            type="button"
                            variants={{
                              hidden: { opacity: 0, scale: 0.85 },
                              visible: { opacity: 1, scale: 1 },
                            }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => {
                              setNavMenuOpen(false)
                              goToSection(idx + 1)
                            }}
                            className={`w-7 h-7 rounded-full border text-[11px] tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                              isCurrent
                                ? 'border-[#F3D06B] bg-[#D4AF37]/25 text-[#F3D06B] font-semibold'
                                : isVoted
                                  ? 'border-[#D4AF37]/45 bg-[#D4AF37]/12 text-[#F5F5F0]'
                                  : 'border-white/10 bg-white/[0.04] text-[#A1A1AA] hover:border-white/25'
                            }`}
                          >
                            {idx + 1}
                          </motion.button>
                        )
                      })}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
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
            const isNearby = Math.abs(index + 1 - currentSectionIndex) <= 1
            return (
              <TernaCard
                key={terna.id}
                terna={terna}
                ternaNumber={index + 1}
                selectedNominadoId={selections[terna.id]}
                onSelect={handleSelect}
                hasNext={!isLast}
                isNearby={isNearby}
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
