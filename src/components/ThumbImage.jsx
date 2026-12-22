import { useState } from 'react'

export function preloadImages(urls) {
  if (typeof window === 'undefined') return
  urls.forEach((url) => {
    if (!url) return
    const img = new Image()
    img.decoding = 'async'
    img.src = url
  })
}

export default function ThumbImage({
  src,
  alt,
  priority = false,
  className = 'w-full h-full object-cover',
}) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className="relative w-full h-full bg-[#1B1B20]">
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        className={`${className} transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  )
}
