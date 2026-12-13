import { useEffect, useState } from 'react'
import { Award, Users, BarChart3, LogOut, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import AdminLogin from '../components/AdminLogin'
import AdminTernas from '../components/AdminTernas'
import AdminFamiliares from '../components/AdminFamiliares'
import AdminStats from '../components/AdminStats'

const TABS = [
  { id: 'ternas', label: 'Ternas y Nominados', icon: Award },
  { id: 'familiares', label: 'Familiares e Invitaciones', icon: Users },
  { id: 'resultados', label: 'Resultados en Tiempo Real', icon: BarChart3 },
]

export default function Admin() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('ternas')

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
            onClick={() => supabase.auth.signOut()}
            className="px-3.5 py-2 border border-white/15 hover:border-white/30 text-xs uppercase tracking-wider text-[#A1A1AA] hover:text-[#F5F5F0] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>

        {/* Pestañas */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex overflow-x-auto no-scrollbar gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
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
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'ternas' && <AdminTernas />}
        {activeTab === 'familiares' && <AdminFamiliares />}
        {activeTab === 'resultados' && <AdminStats />}
      </main>
    </div>
  )
}
