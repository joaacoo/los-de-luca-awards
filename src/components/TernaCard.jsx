import { memo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ChevronDown, ChevronLeft, ChevronRight, User } from 'lucide-react'
import CleanVideo from './CleanVideo'

function TernaCard({
  terna,
  ternaNumber,
  selectedNominadoId,
  onSelect,
  onNext,
  hasNext,
  footerContent,
  isNearby = true,
}) {
  const carouselRef = useRef(null)
  const mobilePillRef = useRef(null)
  const desktopCarouselRef = useRef(null)
  const carouselTouchStartRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [desktopActiveIndex, setDesktopActiveIndex] = useState(0)
  const [lockHorizontal, setLockHorizontal] = useState(false)
  const [isGlowing, setIsGlowing] = useState(false)
  const nominados = terna.nominados || []
  const maxDesktopIndex = Math.max(0, nominados.length - 4)

  const triggerGlow = () => {
    setIsGlowing(true)
    setTimeout(() => setIsGlowing(false), 320)
  }

  const isVideoUrl = (url) => {
    if (!url) return false
    const clean = url.split(/[?#]/)[0].toLowerCase()
    return ['.mp4', '.mov', '.webm', '.mkv', '.ogg', '.m4v', '.3gp'].some(
      (ext) => clean.endsWith(ext)
    )
  }

  const handleScroll = () => {
    const el = carouselRef.current
    if (!el || nominados.length === 0) return
    const maxScroll = el.scrollWidth - el.clientWidth
    const maxIndex = nominados.length - 1

    if (mobilePillRef.current && maxScroll > 0 && maxIndex > 0) {
      const ratio = Math.max(0, Math.min(1, el.scrollLeft / maxScroll))
      mobilePillRef.current.style.transform = `translate3d(${ratio * maxIndex * 14}px, 0, 0)`
    }

    if (maxScroll > 0 && el.scrollLeft >= maxScroll - 2) {
      setActiveIndex((prev) => (prev === maxIndex ? prev : maxIndex))
      return
    }
    const center = el.scrollLeft + el.clientWidth / 2
    let closestIdx = 0
    let closestDist = Infinity
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i]
      const childCenter = child.offsetLeft + child.offsetWidth / 2
      const dist = Math.abs(childCenter - center)
      if (dist < closestDist) {
        closestDist = dist
        closestIdx = i
      }
    }
    const nextIdx = Math.max(0, Math.min(closestIdx, maxIndex))
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx))
  }

  const scrollToCard = (index) => {
    const el = carouselRef.current
    if (!el) return
    const clamped = Math.max(0, Math.min(index, nominados.length - 1))
    const child = el.children[clamped]
    if (child) {
      const targetLeft =
        child.offsetLeft + child.offsetWidth / 2 - el.clientWidth / 2
      el.scrollTo({ left: targetLeft, behavior: 'smooth' })
    }
    setActiveIndex(clamped)
  }

  const handleDesktopScroll = () => {
    const el = desktopCarouselRef.current
    if (!el || nominados.length <= 4) return
    const maxScroll = el.scrollWidth - el.clientWidth
    if (maxScroll > 0 && el.scrollLeft >= maxScroll - 2) {
      setDesktopActiveIndex(maxDesktopIndex)
      return
    }
    const firstChild = el.children[0]
    const step = firstChild ? firstChild.offsetWidth + 24 : el.clientWidth / 4
    const idx = Math.round(el.scrollLeft / step)
    setDesktopActiveIndex(Math.max(0, Math.min(idx, maxDesktopIndex)))
  }

  const scrollDesktopTo = (index) => {
    const el = desktopCarouselRef.current
    if (!el) return
    const clamped = Math.max(0, Math.min(index, maxDesktopIndex))
    const child = el.children[clamped]
    if (child) {
      el.scrollTo({ left: child.offsetLeft, behavior: 'smooth' })
    }
    setDesktopActiveIndex(clamped)
  }

  return (
    <section
      id={`terna-${terna.id}`}
      className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-between pt-16 pb-5 px-4 sm:px-6 max-w-6xl mx-auto border-t border-white/[0.06]"
    >
      {typeof ternaNumber === 'number' && (
        <span className="absolute top-16 left-4 sm:left-6 text-sm sm:text-base font-semibold tracking-[0.18em] text-[#F3D06B]/85 tabular-nums select-none">
          {String(ternaNumber).padStart(2, '0')}
        </span>
      )}
      <div className="my-auto">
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
                  style={{ touchAction: 'pan-x' }}
                  onTouchStart={(e) => {
                    carouselTouchStartRef.current = {
                      x: e.touches[0].clientX,
                      y: e.touches[0].clientY,
                    }
                    setLockHorizontal(false)
                  }}
                  onTouchMove={(e) => {
                    if (!carouselTouchStartRef.current) return
                    const dx = Math.abs(
                      e.touches[0].clientX - carouselTouchStartRef.current.x
                    )
                    const dy = Math.abs(
                      e.touches[0].clientY - carouselTouchStartRef.current.y
                    )
                    if (dy > dx && dy > 6) {
                      setLockHorizontal(true)
                    }
                  }}
                  onTouchEnd={() => {
                    carouselTouchStartRef.current = null
                    setLockHorizontal(false)
                  }}
                  className={`flex gap-4 snap-x snap-mandatory no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] px-[11%] ${lockHorizontal ? 'overflow-x-hidden' : 'overflow-x-auto'
                    }`}
                >
                  {nominados.map((nom) => {
                    const isSelected = selectedNominadoId === nom.id
                    return (
                      <div
                        key={nom.id}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          onSelect(terna.id, nom.id)
                          e.currentTarget.scrollIntoView({
                            behavior: 'smooth',
                            inline: 'center',
                            block: 'nearest',
                          })
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onSelect(terna.id, nom.id)
                          }
                        }}
                        className={`w-[78%] shrink-0 snap-center text-left bg-[#1B1B20] border transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${isSelected
                          ? 'border-[#D4AF37]'
                          : 'border-white/10 hover:border-white/25'
                          }`}
                      >
                        <div className="relative aspect-[4/5] w-full bg-[#121215] overflow-hidden">
                          {nom.foto_url ? (
                            isVideoUrl(nom.foto_url) ? (
                              <CleanVideo
                                src={nom.foto_url}
                                stopPropagation
                                preload={isNearby ? 'metadata' : 'none'}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={nom.foto_url}
                                alt={nom.nombre}
                                loading={isNearby ? 'eager' : 'lazy'}
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            )
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/40">
                              <User className="w-12 h-12" strokeWidth={1} />
                            </div>
                          )}

                          {isSelected && (
                            <div className="pointer-events-none absolute top-3 right-3 z-30 bg-[#121215]/90 border border-[#D4AF37] text-[#F3D06B] px-2.5 py-1 text-xs font-medium tracking-wider uppercase flex items-center gap-1.5">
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
                      </div>
                    )
                  })}
                </div>

                {/* Controles sutiles mobile: flechas fijas + indicador dorado continuo en GPU */}
                {nominados.length > 1 && (
                  <div className="flex items-center justify-center gap-4 mt-5">
                    <motion.button
                      type="button"
                      onClick={() => {
                        if (activeIndex > 0) scrollToCard(activeIndex - 1)
                      }}
                      aria-disabled={activeIndex === 0}
                      aria-label="Nominado anterior"
                      animate={{ opacity: activeIndex === 0 ? 0.25 : 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 320,
                        damping: 32,
                        mass: 0.8,
                      }}
                      className={`shrink-0 p-1.5 text-[#A1A1AA] transition-colors duration-200 ${
                        activeIndex === 0
                          ? 'pointer-events-none'
                          : 'hover:text-[#F3D06B]'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </motion.button>

                    <div
                      className="relative flex items-center justify-between shrink-0 h-1.5"
                      style={{ width: `${(nominados.length - 1) * 14 + 20}px` }}
                    >
                      {/* Puntos base fijos (sin animar width) */}
                      <div className="flex items-center gap-2 mx-auto">
                        {nominados.map((nom, idx) => (
                          <button
                            key={nom.id}
                            type="button"
                            onClick={() => scrollToCard(idx)}
                            aria-label={`Ir a ${nom.nombre}`}
                            className="w-1.5 h-1.5 rounded-full bg-white/20 shrink-0"
                          />
                        ))}
                      </div>
                      {/* Píldora dorada sincronizada 1:1 en GPU */}
                      <div
                        ref={mobilePillRef}
                        aria-hidden="true"
                        style={{
                          transform: `translate3d(${activeIndex * 14}px, 0, 0)`,
                          willChange: 'transform',
                        }}
                        className="pointer-events-none absolute left-0 top-0 h-1.5 w-5 rounded-full bg-[#D4AF37]"
                      />
                    </div>

                    <motion.button
                      type="button"
                      onClick={() => {
                        if (activeIndex < nominados.length - 1) {
                          scrollToCard(activeIndex + 1)
                        }
                      }}
                      aria-disabled={activeIndex === nominados.length - 1}
                      aria-label="Siguiente nominado"
                      animate={{
                        opacity: activeIndex === nominados.length - 1 ? 0.25 : 1,
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 320,
                        damping: 32,
                        mass: 0.8,
                      }}
                      className={`shrink-0 p-1.5 text-[#A1A1AA] transition-colors duration-200 ${
                        activeIndex === nominados.length - 1
                          ? 'pointer-events-none'
                          : 'hover:text-[#F3D06B]'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop: Centrado dinámico para 1-3, grilla de 4 para 4, o carrusel horizontal para >4 */}
            {nominados.length > 4 ? (
              <div className="hidden md:block">
                <div
                  ref={desktopCarouselRef}
                  onScroll={handleDesktopScroll}
                  className="flex gap-6 overflow-x-auto snap-x snap-mandatory no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                >
                  {nominados.map((nom) => {
                    const isSelected = selectedNominadoId === nom.id
                    return (
                      <div
                        key={nom.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelect(terna.id, nom.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onSelect(terna.id, nom.id)
                          }
                        }}
                        className={`group w-[calc((100%-72px)/4)] shrink-0 snap-start text-left bg-[#1B1B20] border transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                          isSelected
                            ? 'border-[#D4AF37]'
                            : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="relative aspect-[4/5] w-full bg-[#121215] overflow-hidden">
                          {nom.foto_url ? (
                            isVideoUrl(nom.foto_url) ? (
                              <CleanVideo
                                src={nom.foto_url}
                                stopPropagation
                                preload={isNearby ? 'metadata' : 'none'}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={nom.foto_url}
                                alt={nom.nombre}
                                loading={isNearby ? 'eager' : 'lazy'}
                                decoding="async"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              />
                            )
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/40">
                              <User className="w-12 h-12" strokeWidth={1} />
                            </div>
                          )}

                          {isSelected && (
                            <div className="pointer-events-none absolute top-3 right-3 z-30 bg-[#121215]/90 border border-[#D4AF37] text-[#F3D06B] px-2.5 py-1 text-xs font-medium tracking-wider uppercase flex items-center gap-1.5">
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
                      </div>
                    )
                  })}
                </div>

                {/* Controles desktop: mismos estilos, flechas y puntitos dorados que mobile */}
                <div className="flex items-center justify-center gap-4 mt-5">
                  <button
                    type="button"
                    onClick={() => scrollDesktopTo(desktopActiveIndex - 1)}
                    disabled={desktopActiveIndex === 0}
                    aria-label="Nominado anterior"
                    className="shrink-0 p-1.5 text-[#A1A1AA] hover:text-[#F3D06B] disabled:opacity-25 transition-[color,opacity] duration-200 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div
                    className="flex items-center justify-center gap-2 shrink-0"
                    style={{ width: `${maxDesktopIndex * 14 + 20}px` }}
                  >
                    {Array.from({ length: maxDesktopIndex + 1 }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => scrollDesktopTo(idx)}
                        aria-label={`Ir a posición ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                          idx === desktopActiveIndex
                            ? 'w-5 bg-[#D4AF37]'
                            : 'w-1.5 bg-white/20'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollDesktopTo(desktopActiveIndex + 1)}
                    disabled={desktopActiveIndex === maxDesktopIndex}
                    aria-label="Siguiente nominado"
                    className="shrink-0 p-1.5 text-[#A1A1AA] hover:text-[#F3D06B] disabled:opacity-25 transition-[color,opacity] duration-200 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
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
                  <div
                    key={nom.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(terna.id, nom.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelect(terna.id, nom.id)
                      }
                    }}
                    className={`group text-left bg-[#1B1B20] border transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${nominados.length <= 3 ? 'w-64 sm:w-72' : ''
                      } ${isSelected
                        ? 'border-[#D4AF37]'
                        : 'border-white/10 hover:border-white/30'
                      }`}
                  >
                    <div className="relative aspect-[4/5] w-full bg-[#121215] overflow-hidden">
                      {nom.foto_url ? (
                        isVideoUrl(nom.foto_url) ? (
                          <CleanVideo
                            src={nom.foto_url}
                            stopPropagation
                            preload={isNearby ? 'metadata' : 'none'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={nom.foto_url}
                            alt={nom.nombre}
                            loading={isNearby ? 'eager' : 'lazy'}
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        )
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]/40">
                          <User className="w-12 h-12" strokeWidth={1} />
                        </div>
                      )}

                      {isSelected && (
                        <div className="pointer-events-none absolute top-3 right-3 z-30 bg-[#121215]/90 border border-[#D4AF37] text-[#F3D06B] px-2.5 py-1 text-xs font-medium tracking-wider uppercase flex items-center gap-1.5">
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
                  </div>
                )
              })}
            </div>
            )}
          </>
        )}
      </div>

      {/* Flecha discreta para avanzar a la siguiente terna o botón de envío en la última */}
      {hasNext ? (
        <div className="flex justify-center mt-4">
          <button
            type="button"
            onPointerDown={triggerGlow}
            onClick={() => {
              triggerGlow()
              onNext()
            }}
            aria-label="Siguiente terna"
            className={`h-11 px-5 rounded-full bg-[#1B1B20]/85 backdrop-blur-md border text-[#F5F5F0] text-xs font-medium tracking-[0.12em] uppercase transition-all duration-500 ease-out inline-flex items-center gap-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${isGlowing
              ? 'border-[#F3D06B]/80 bg-[#D4AF37]/[0.14] shadow-[0_0_0_3px_rgba(212,175,55,0.22),0_0_24px_rgba(212,175,55,0.34)]'
              : 'border-[#D4AF37]/30 hover:border-[#D4AF37]/60'
              }`}
          >
            <span>Siguiente</span>
            <ChevronDown className="w-4 h-4 text-[#F3D06B]" strokeWidth={1.75} />
          </button>
        </div>
      ) : (
        footerContent && <div className="mt-4">{footerContent}</div>
      )}
    </section>
  )
}

export default memo(TernaCard)
