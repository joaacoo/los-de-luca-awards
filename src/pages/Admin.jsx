import { useEffect, useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Award, Users, BarChart3, LogOut, Loader2, UserCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import AdminLogin from '../components/AdminLogin'
import AdminParticipantes from '../components/AdminParticipantes'
import AdminTernas from '../components/AdminTernas'
import AdminFamiliares from '../components/AdminFamiliares'
import AdminStats from '../components/AdminStats'

const TABS = [
  { id: 'participantes', label: 'Participantes', icon: UserCheck },
  { id: 'ternas', label: 'Ternas y Nominados', icon: Award },
  { id: 'resultados', label: 'Resultados en Tiempo Real', icon: BarChart3 },
  { id: 'familiares', label: 'Familiares e Invitaciones', icon: Users },
]

export default function Admin() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('participantes')
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const tabsRef = useRef(null)

  const updateScrollIndicators = useCallback(() => {
    const el = tabsRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    updateScrollIndicators()
    const el = tabsRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateScrollIndicators)
    observer.observe(el)
    return () => observer.disconnect()
  }, [updateScrollIndicators, session])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
      }
    )

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#121215] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#D4AF37] animate-spin" />
      </div>
    )
  }

  if (!session) {
    return <AdminLogin />
  }

  return (
    <div className="h-[100dvh] overflow-y-auto overscroll-y-contain bg-[#121215] text-[#F5F5F0]">
      <header className="border-b border-white/10 bg-[#1B1B20]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
              Administración
            </p>
            <h1 className="mt-2 font-sans text-xl sm:text-2xl font-bold tracking-normal text-[#F5F5F0]">
              Los De Luca Awards
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="px-3.5 py-2 border border-white/15 hover:border-white/30 text-xs uppercase tracking-wider text-[#A1A1AA] hover:text-[#F5F5F0] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>

        {/* Pestañas */}
        <div className="relative max-w-5xl mx-auto">
          {canScrollLeft && (
            <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-10 z-10 bg-gradient-to-r from-[#1B1B20] via-[#1B1B20]/80 to-transparent" />
          )}
          {canScrollRight && (
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 z-10 bg-gradient-to-l from-[#1B1B20] via-[#1B1B20]/80 to-transparent" />
          )}

          <div
            ref={tabsRef}
            onScroll={updateScrollIndicators}
            className="px-4 sm:px-6 flex overflow-x-auto no-scrollbar gap-2"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={(e) => {
                    setActiveTab(tab.id)
                    e.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'center',
                      block: 'nearest',
                    })
                  }}
                  className={`px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#D4AF37] text-[#F3D06B]'
                      : 'border-transparent text-[#A1A1AA] hover:text-[#F5F5F0]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setShowLogoutConfirm(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#1B1B20] border border-white/10 rounded-2xl p-6 space-y-5 shadow-2xl"
            >
              <h2 className="font-sans text-lg font-semibold text-[#F5F5F0]">
                ¿Estás seguro que querés salir?
              </h2>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="px-4 py-2 border border-white/15 hover:border-white/30 text-xs uppercase tracking-wider text-[#A1A1AA] hover:text-[#F5F5F0] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutConfirm(false)
                    supabase.auth.signOut()
                  }}
                  className="px-4 py-2 bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Sí, salir
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'participantes' && <AdminParticipantes />}
        <div className={activeTab === 'ternas' ? 'block' : 'hidden'}>
          <AdminTernas />
        </div>
        {activeTab === 'resultados' && <AdminStats />}
        {activeTab === 'familiares' && <AdminFamiliares />}
      </main>
    </div>
  )
}
