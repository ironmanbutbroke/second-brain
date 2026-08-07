import { useEffect, useState } from 'react'
import { getPhoto } from '../lib/photos'

/** Loads a photo's data URL from IndexedDB by id. */
export const PhotoImg = ({
  id,
  alt,
  className = '',
}: {
  id: string
  alt: string
  className?: string
}) => {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    getPhoto(id).then((v) => {
      if (alive) setSrc(v ?? null)
    })
    return () => {
      alive = false
    }
  }, [id])

  if (!src) return <div className={`animate-pulse bg-panel-2 ${className}`} />
  return <img src={src} alt={alt} className={className} loading="lazy" />
}
