import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ArrowDown, ChevronLeft, ChevronRight, User } from 'lucide-react'

export default function TernaCard({
  terna,
  selectedNominadoId,
  onSelect,
  onNext,
  hasNext,
}) {
  const carouselRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const nominados = terna.nominados || []

  const isVideoUrl = (url) => {
    if (!url) return false
    const clean = url.split('?')[0].toLowerCase()
    return ['.mp4', '.mov', '.webm', '.mkv', '.ogg'].some((ext) =>
      clean.endsWith(ext)
    )
  }

  const handleScroll = () => {
    const el = carouselRef.current
    if (!el || nominados.length === 0) return
    const cardWidth = el.clientWidth * 0.78
    const idx = Math.round(el.scrollLeft / cardWidth)
    setActiveIndex(Math.max(0, Math.min(idx, nominados.length - 1)))
  }

  const scrollToCard = (index) => {
    const el = carouselRef.current
    if (!el) return
    const clamped = Math.max(0, Math.min(index, nominados.length - 1))
    const cardWidth = el.clientWidth * 0.78
    el.scrollTo({ left: clamped * cardWidth, behavior: 'smooth' })
  }

  return (
    <section
      id={`terna-${terna.id}`}
      className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto border-t border-white/[0.06]"
    >
      {/* Título de la terna (sin texto descriptivo) */}
      <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold text-center text-[#F5F5F0] tracking-wide mb-10 sm:mb-14 px-2">
        {terna.titulo}
      </h2>

      {nominados.length === 0 ? (
        <p className="text-center text-sm text-[#A1A1AA]">
          No hay nominados cargados en esta terna.
        </p>
      ) : (
        <>
          {/* Mobile: Carrusel horizontal con scroll-snap (~78% ancho) */}
          <div className="md:hidden">
            <div className="relative">
              <div
                ref={carouselRef}
                onScroll={handleScroll}
                className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar px-[11%]"
              >
                {nominados.map((nom) => {
                  const isSelected = selectedNominadoId === nom.id
                  return (
                    <button
                      key={nom.id}
                      type="button"
                      onClick={() => onSelect(terna.id, nom.id)}
                      className={`w-[78%] shrink-0 snap-center text-left bg-[#141417] border transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                        isSelected
                          ? 'border-[#D4AF37]'
                          : 'border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="relative aspect-[4/5] w-full bg-[#09090B] overflow-hidden">
                        {nom.foto_url ? (
                          isVideoUrl(nom.foto_url) ? (
                            <video
                              src={nom.foto_url}
                              controls
                              playsInline
                              preload="metadata"
                              onClick={(e) => e.stopPropagation()}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={nom.foto_url}
                              alt={nom.nombre}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          )
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/40">
                            <User className="w-12 h-12" strokeWidth={1} />
                          </div>
                        )}

                        {isSelected && (
                          <div className="absolute top-3 right-3 bg-[#09090B]/90 border border-[#D4AF37] text-[#F3D06B] px-2.5 py-1 text-xs font-medium tracking-wider uppercase flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5" strokeWidth={2} />
                            <span>Elegido</span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 text-center">
                        <p className="font-medium text-base text-[#F5F5F0] truncate">
                          {nom.nombre}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Controles sutiles mobile: flechas + puntitos dorados */}
              {nominados.length > 1 && (
                <div className="flex items-center justify-center gap-4 mt-5">
                  <button
                    type="button"
                    onClick={() => scrollToCard(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label="Nominado anterior"
                    className="p-1.5 text-[#A1A1AA] hover:text-[#F3D06B] disabled:opacity-25 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    {nominados.map((nom, idx) => (
                      <button
                        key={nom.id}
                        type="button"
                        onClick={() => scrollToCard(idx)}
                        aria-label={`Ir a ${nom.nombre}`}
                        className={`h-1.5 rounded-full transition-all duration-200 ${
                          idx === activeIndex
                            ? 'w-5 bg-[#D4AF37]'
                            : 'w-1.5 bg-white/20'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollToCard(activeIndex + 1)}
                    disabled={activeIndex === nominados.length - 1}
                    aria-label="Siguiente nominado"
                    className="p-1.5 text-[#A1A1AA] hover:text-[#F3D06B] disabled:opacity-25 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Desktop: Centrado dinámico para 1-3 nominados, o grilla de 3-4 columnas */}
          <div
            className={
              nominados.length <= 3
                ? 'hidden md:flex md:flex-wrap md:justify-center md:gap-6'
                : 'hidden md:grid md:grid-cols-3 lg:grid-cols-4 gap-6 justify-center'
            }
          >
            {nominados.map((nom) => {
              const isSelected = selectedNominadoId === nom.id
              return (
                <button
                  key={nom.id}
                  type="button"
                  onClick={() => onSelect(terna.id, nom.id)}
                  className={`group text-left bg-[#141417] border transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                    nominados.length <= 3 ? 'w-64 sm:w-72' : ''
                  } ${
                    isSelected
                      ? 'border-[#D4AF37]'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full bg-[#09090B] overflow-hidden">
                    {nom.foto_url ? (
                      isVideoUrl(nom.foto_url) ? (
                        <video
                          src={nom.foto_url}
                          controls
                          playsInline
                          preload="metadata"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={nom.foto_url}
                          alt={nom.nombre}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      )
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/40">
                        <User className="w-12 h-12" strokeWidth={1} />
                      </div>
                    )}

                    {isSelected && (
                      <div className="absolute top-3 right-3 bg-[#09090B]/90 border border-[#D4AF37] text-[#F3D06B] px-2.5 py-1 text-xs font-medium tracking-wider uppercase flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" strokeWidth={2} />
                        <span>Elegido</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 text-center">
                    <p className="font-medium text-base text-[#F5F5F0] truncate">
                      {nom.nombre}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}

      {/* Botón iconográfico minimalista para avanzar a la siguiente terna */}
      <AnimatePresence>
        {selectedNominadoId && hasNext && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="flex justify-center mt-10"
          >
            <button
              type="button"
              onClick={onNext}
              aria-label="Siguiente terna"
              className="w-11 h-11 rounded-full border border-[#D4AF37]/60 bg-[#141417] text-[#F3D06B] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              <ArrowDown className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
