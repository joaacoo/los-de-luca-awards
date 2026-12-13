import { useState } from 'react'
import { Lock, Loader2, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError('')

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (authError) {
      setError('Credenciales inválidas. Verificá tu email y contraseña.')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-[100dvh] bg-[#121215] text-[#F5F5F0] flex items-center justify-center px-6 py-12">
      <div className="max-w-md w-full bg-[#1B1B20] border border-white/10 p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 flex items-center justify-center text-[#D4AF37]">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              Panel Privado
            </p>
            <h1 className="mt-2 font-sans text-2xl font-bold tracking-normal text-[#F5F5F0]">
              Los De Luca Awards
            </h1>
          </div>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-red-950/40 border border-red-500/40 text-red-200 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ejemplo.com"
              className="w-full bg-[#121215] border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/40 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5"
            >
              Contraseña
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#121215] border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-[#F5F5F0] placeholder:text-[#A1A1AA]/40 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-[#D4AF37] hover:bg-[#F3D06B] text-[#121215] font-semibold text-sm uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Ingresando...</span>
              </>
            ) : (
              <span>Ingresar al panel</span>
            )}
          </button>
        </form>
      </div>
    </main>
  )
}
