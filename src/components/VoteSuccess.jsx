import { motion } from 'framer-motion'
import { CheckCircle2, Award, User } from 'lucide-react'

export default function VoteSuccess({ nombre, ternas, selections }) {
  return (
    <main className="h-[100dvh] overflow-y-auto overscroll-y-contain bg-[#121215] text-[#F5F5F0] px-6 py-16 sm:py-24">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-2xl mx-auto"
      >
        <div className="text-center mb-12">
          <div className="mx-auto mb-6 w-14 h-14 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/10 flex items-center justify-center text-[#F3D06B]">
            <CheckCircle2 className="w-7 h-7" strokeWidth={1.5} />
          </div>

          <p className="font-serif tracking-[0.22em] text-xs uppercase text-[#D4AF37] mb-3 flex items-center justify-center gap-2">
            <Award className="w-3.5 h-3.5" />
            <span>Los De Luca Awards</span>
          </p>

          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#F5F5F0] mb-4">
            Tus votos ya fueron registrados
          </h1>

          <p className="text-sm sm:text-base text-[#A1A1AA]">
            Gracias por participar, {nombre}. Tu votación quedó guardada de forma definitiva.
          </p>
        </div>

        {/* Resumen de elecciones */}
        <div className="bg-[#1B1B20] border border-white/10 divide-y divide-white/[0.06]">
          <div className="px-6 py-4 border-b border-white/10">
            <h2 className="font-serif text-lg tracking-wide text-[#F3D06B]">
              Resumen de tus elecciones
            </h2>
          </div>

          {ternas.map((terna) => {
            const nomId = selections[terna.id]
            const nominado = (terna.nominados || []).find((n) => n.id === nomId)

            return (
              <div
                key={terna.id}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    {terna.titulo}
                  </p>
                  <p className="text-base font-medium text-[#F5F5F0] truncate">
                    {nominado ? nominado.nombre : 'Sin selección'}
                  </p>
                </div>

                {nominado && (
                  <div className="w-11 h-14 shrink-0 bg-[#121215] border border-white/10 overflow-hidden">
                    {nominado.foto_url ? (
                      <img
                        src={nominado.foto_url}
                        alt={nominado.nombre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/40">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </motion.div>
    </main>
  )
}
