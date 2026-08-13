import { useRef, useState } from 'react'
import { PhotoImg } from './PhotoImg'
import { fileToScaledDataUrl, putPhoto } from '../lib/photos'
import { uid } from '../lib/id'

/**
 * Tap-to-pick cover image. Stores the scaled image in IndexedDB (same
 * `photo:` keyspace the gallery and backups already use) and hands back its id.
 */
export const PhotoPicker = ({
  photoId,
  onChange,
  label = 'cover',
  className = 'h-16 w-16',
  rounded = 'rounded-xl',
}: {
  photoId?: string
  onChange: (id: string | undefined) => void
  label?: string
  className?: string
  rounded?: string
}) => {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const pick = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const id = uid()
      await putPhoto(id, await fileToScaledDataUrl(file, 900, 0.8))
      onChange(id)
    } finally {
      setBusy(false)
      if (ref.current) ref.current.value = ''
    }
  }

  return (
    <div className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        aria-label={photoId ? `Change ${label}` : `Add ${label}`}
        className={`h-full w-full overflow-hidden border border-line/70 bg-night/50 transition-colors hover:border-candle/50 ${rounded}`}
      >
        {photoId ? (
          <PhotoImg id={photoId} alt={label} className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center text-lg text-ink-faint">
            {busy ? '…' : '＋'}
          </span>
        )}
      </button>

      {photoId && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          aria-label={`Remove ${label}`}
          className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full border border-line bg-panel text-[10px] text-ink-faint hover:text-red-400"
        >
          ✕
        </button>
      )}

      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  )
}
