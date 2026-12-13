import { motion } from 'framer-motion'
import { KeyRound } from 'lucide-react'

export default function InvalidInvite() {
  return (
    <main className="min-h-[100dvh] bg-[#121215] text-[#F5F5F0] flex items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md w-full bg-[#1B1B20] border border-white/10 p-8 sm:p-10 text-center"
      >
        <div className="mx-auto mb-6 w-12 h-12 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 flex items-center justify-center text-[#D4AF37]">
          <KeyRound className="w-5 h-5" strokeWidth={1.5} />
        </div>

        <p className="font-sans tracking-[0.22em] text-xs uppercase text-[#D4AF37] mb-5">
          Los De Luca Awards
        </p>

        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F0] mb-4">
          Acceso privado
        </h1>

        <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
          Necesitás tu invitación personal para acceder a la votación.
        </p>
      </motion.div>
    </main>
  )
}
