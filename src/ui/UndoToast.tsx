import { useEffect, useState } from 'react'
import { useUndo } from '../store/undo'

const LIFETIME_MS = 7000

export const UndoToast = () => {
  const { entry, undo, dismiss } = useUndo()
  const [remaining, setRemaining] = useState(1)

  useEffect(() => {
    if (!entry) return
    setRemaining(1)
    const tick = setInterval(() => {
      const left = 1 - (Date.now() - entry.at) / LIFETIME_MS
      if (left <= 0) dismiss()
      else setRemaining(left)
    }, 100)
    return () => clearInterval(tick)
  }, [entry, dismiss])

  if (!entry) return null

  return (
    <div
      className="no-print fixed inset-x-0 z-50 flex justify-center px-4"
      style={{ bottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 overflow-hidden rounded-2xl border border-line bg-panel-2/95 py-2.5 pl-4 pr-2 shadow-lg backdrop-blur-md">
        <span className="min-w-0 flex-1 truncate text-sm text-ink">
          Deleted <span className="text-ink-dim">{entry.label}</span>
        </span>
        <button
          onClick={undo}
          className="shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-medium text-night transition-transform active:scale-95"
          style={{ background: 'var(--color-candle)' }}
        >
          Undo
        </button>
        <button
          onClick={dismiss}
          aria-label="Dismiss"
          className="shrink-0 px-1.5 text-ink-faint hover:text-ink"
        >
          ✕
        </button>
        {/* time remaining */}
        <span
          className="absolute inset-x-0 bottom-0 h-0.5 origin-left transition-transform duration-100 ease-linear"
          style={{ background: 'var(--color-candle)', transform: `scaleX(${remaining})` }}
        />
      </div>
    </div>
  )
}
