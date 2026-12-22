import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, X } from 'lucide-react'

function withFirstFrame(url) {
  if (!url || url.includes('#') || url.startsWith('blob:')) return url
  return `${url}#t=0.001`
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function CleanVideo({
  src,
  className = 'w-full h-full object-cover',
  stopPropagation = false,
  compact = false,
  preload = 'metadata',
}) {
  const modalVideoRef = useRef(null)
  const previewVideoRef = useRef(null)
  const timelineRef = useRef(null)

  const [isOpen, setIsOpen] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const [isVertical, setIsVertical] = useState(false)
  const [isCloseGlowing, setIsCloseGlowing] = useState(false)
  const [progress, setProgress] = useState(0)

  const triggerCloseGlow = () => {
    setIsCloseGlowing(true)
    setTimeout(() => setIsCloseGlowing(false), 320)
  }
  const [scrubTime, setScrubTime] = useState(0)

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    const prevTouchAction = document.body.style.touchAction
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    return () => {
      document.body.style.overflow = prevOverflow
      document.body.style.touchAction = prevTouchAction
    }
  }, [isOpen])

  const handleOpen = (e) => {
    if (stopPropagation) e.stopPropagation()
    setIsOpen(true)
    setIsPlaying(true)
    setIsLoading(true)
    setIsScrubbing(false)
    setProgress(0)
    setScrubTime(0)
  }

  const handleClose = (e) => {
    e.stopPropagation()
    setIsOpen(false)
    setIsPlaying(false)
    setIsLoading(false)
    setIsScrubbing(false)
    setProgress(0)
  }

  const handleTimeUpdate = () => {
    if (isScrubbing) return
    const video = modalVideoRef.current
    if (!video || !video.duration) return
    setIsLoading(false)
    setProgress((video.currentTime / video.duration) * 100)
  }

  const getRatioFromClientX = (clientX) => {
    const bar = timelineRef.current
    if (!bar) return 0
    const rect = bar.getBoundingClientRect()
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }

  const updateScrubPreview = (clientX) => {
    const video = modalVideoRef.current
    if (!video || !video.duration) return
    const ratio = getRatioFromClientX(clientX)
    const targetTime = ratio * video.duration
    setProgress(ratio * 100)
    setScrubTime(targetTime)
    if (previewVideoRef.current) {
      previewVideoRef.current.currentTime = targetTime
    }
  }

  const handlePointerDown = (e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsScrubbing(true)
    updateScrubPreview(e.clientX)
  }

  const handlePointerMove = (e) => {
    if (!isScrubbing) return
    e.stopPropagation()
    updateScrubPreview(e.clientX)
  }

  const handlePointerUp = (e) => {
    if (!isScrubbing) return
    e.stopPropagation()
    const video = modalVideoRef.current
    if (video && video.duration) {
      const ratio = getRatioFromClientX(e.clientX)
      video.currentTime = ratio * video.duration
      setProgress(ratio * 100)
    }
    setIsScrubbing(false)
  }

  const handleToggleModalVideo = (e) => {
    e.stopPropagation()
    const video = modalVideoRef.current
    if (!video) return

    if (video.paused) {
      setIsPlaying(true)
      video.play()
    } else {
      setIsPlaying(false)
      video.pause()
    }
  }

  return (
    <>
      <div className="relative w-full h-full select-none">
        <video
          src={withFirstFrame(src)}
          playsInline
          preload={preload}
          muted
          className={className}
        />
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#121215]/20">
          <button
            type="button"
            onClick={handleOpen}
            aria-label="Reproducir video"
            className={`pointer-events-auto rounded-full bg-[#121215]/75 border border-white/25 text-[#F5F5F0] hover:border-[#D4AF37] hover:text-[#F3D06B] flex items-center justify-center cursor-pointer transition-colors ${
              compact ? 'w-7 h-7' : 'w-11 h-11'
            }`}
          >
            <Play
              className={`fill-current ml-0.5 ${
                compact ? 'w-3.5 h-3.5' : 'w-5 h-5'
              }`}
            />
          </button>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                onClick={handleClose}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
              >
                <button
                  type="button"
                  onPointerDown={triggerCloseGlow}
                  onClick={(e) => {
                    triggerCloseGlow()
                    handleClose(e)
                  }}
                  aria-label="Cerrar video"
                  className={`absolute top-[max(0.75rem,env(safe-area-inset-top))] right-4 z-10 h-11 px-4 rounded-full bg-[#1B1B20]/85 backdrop-blur-md border text-[#F5F5F0] text-xs font-medium tracking-[0.12em] uppercase transition-all duration-500 ease-out inline-flex items-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                    isCloseGlowing
                      ? 'border-[#F3D06B]/80 bg-[#D4AF37]/[0.14] shadow-[0_0_0_3px_rgba(212,175,55,0.22),0_0_24px_rgba(212,175,55,0.34)]'
                      : 'border-[#D4AF37]/30 hover:border-[#D4AF37]/60'
                  }`}
                >
                  <X className="w-4 h-4 text-[#F3D06B]" strokeWidth={1.75} />
                  <span>Cerrar</span>
                </button>

                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  onClick={handleToggleModalVideo}
                  className="relative max-w-4xl max-h-[85dvh] w-full flex items-center justify-center cursor-pointer"
                >
                  <video
                    ref={modalVideoRef}
                    src={src}
                    autoPlay
                    playsInline
                    loop
                    onLoadedMetadata={(e) => {
                      const v = e.currentTarget
                      if (v.videoWidth && v.videoHeight) {
                        setIsVertical(v.videoHeight > v.videoWidth)
                      }
                    }}
                    onLoadStart={() => setIsLoading(true)}
                    onWaiting={() => setIsLoading(true)}
                    onPlaying={() => setIsLoading(false)}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={handleTimeUpdate}
                    onEnded={() => setIsPlaying(false)}
                    className="max-h-[85dvh] max-w-full w-auto h-auto object-contain"
                  />
                  {isPlaying && !isLoading && (
                    <div
                      ref={timelineRef}
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="absolute bottom-0 inset-x-0 h-5 flex items-end cursor-pointer touch-none"
                    >
                      <div
                        className={`pointer-events-none absolute bottom-full mb-2 -translate-x-1/2 bg-[#121215] border border-white/20 shadow-xl overflow-hidden transition-opacity duration-100 ${
                          isVertical ? 'w-16 h-24' : 'w-24 h-14'
                        } ${
                          isScrubbing
                            ? 'visible opacity-100'
                            : 'invisible opacity-0'
                        }`}
                        style={{
                          left: isVertical
                            ? `clamp(32px, ${progress}%, calc(100% - 32px))`
                            : `clamp(48px, ${progress}%, calc(100% - 48px))`,
                        }}
                      >
                        <video
                          ref={previewVideoRef}
                          src={withFirstFrame(src)}
                          muted
                          playsInline
                          preload="auto"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0.5 right-1 bg-black/80 px-1 text-[10px] font-medium text-[#F5F5F0] tabular-nums">
                          {formatTime(scrubTime)}
                        </span>
                      </div>
                      <div className="relative w-full h-1 bg-white/25">
                        <div
                          className="h-full bg-[#D4AF37]"
                          style={{ width: `${progress}%` }}
                        />
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#F3D06B] shadow"
                          style={{ left: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {!isPlaying && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full bg-[#121215]/75 border border-white/25 text-[#F5F5F0] flex items-center justify-center">
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      </div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  )
}
