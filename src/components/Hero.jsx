import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, Award } from 'lucide-react'

// Agregá tus fotos familiares en public/hero/ (.jpg o .jpeg) o reemplazá estas rutas por URLs
const HERO_IMAGES = [
  '/hero/1.jpg',
  '/hero/1.jpeg',
  '/hero/2.jpg',
  '/hero/2.jpeg',
  '/hero/3.jpg',
  '/hero/3.jpeg',
  '/hero/4.jpg',
  '/hero/4.jpeg',
]

export default function Hero({ nombre, onScrollToFirst }) {
  const [currentImage, setCurrentImage] = useState(0)

  useEffect(() => {
    if (HERO_IMAGES.length <= 1) return
    const timer = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % HERO_IMAGES.length)
    }, 3000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="relative min-h-[100dvh] flex flex-col items-center justify-between px-6 py-12 sm:py-16 bg-[#09090B] overflow-hidden">
      {/* Slideshow de fondo con filtro grisado y overlay oscuro */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <AnimatePresence mode="sync">
          <motion.img
            key={HERO_IMAGES[currentImage]}
            src={HERO_IMAGES[currentImage]}
            alt=""
            aria-hidden="true"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              setCurrentImage((prev) => (prev + 1) % HERO_IMAGES.length)
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.65 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full object-cover grayscale-[15%]"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/55 via-[#09090B]/30 to-[#09090B]/90" />
      </div>

      {/* Sutil línea superior decorativa */}
      <div className="relative z-10 w-full max-w-5xl flex items-center justify-center pt-2">
        <div className="h-px w-12 bg-[#D4AF37]/40" />
        <Award className="w-11 h-11 sm:w-12 sm:h-12 text-[#D4AF37] mx-4" strokeWidth={1.5} />
        <div className="h-px w-12 bg-[#D4AF37]/40" />
      </div>

      {/* Contenido central */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 text-center max-w-4xl mx-auto my-auto py-8"
      >
        <h1 className="font-sans text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-wide text-[#F5F5F0] uppercase leading-[1.06] mb-8">
          Los De Luca Awards
        </h1>

        <div className="w-16 h-px bg-[#D4AF37]/60 mx-auto mb-8" />

        <p className="text-xl sm:text-2xl md:text-3xl text-[#F3D06B] font-sans font-medium tracking-wide">
          ¡Bienvenido/a {nombre} a Los De Luca Awards!
        </p>
      </motion.div>

      {/* Indicador inferior */}
      <motion.button
        type="button"
        onClick={onScrollToFirst}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.6 }}
        className="relative z-10 group flex flex-col items-center gap-3 text-sm sm:text-base font-medium tracking-[0.16em] uppercase text-[#A1A1AA] hover:text-[#F3D06B] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] px-4 py-2"
      >
        <span>Deslizá hacia abajo para votar</span>
        <motion.span
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="text-[#D4AF37]"
        >
          <ArrowDown className="w-5 h-5" strokeWidth={1.75} />
        </motion.span>
      </motion.button>
    </section>
  )
}
