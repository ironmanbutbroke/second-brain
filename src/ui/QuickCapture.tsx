import { useMemo, useRef, useState } from 'react'
import { interpret } from '../lib/parse'
import { roomById } from '../rooms/registry'

/**
 * One line for the whole house. You type, it tells you where the thing is
 * about to land, Enter commits. The cost of a wrong guess is one Undo tap,
 * which is why it can afford to guess at all.
 */
export const QuickCapture = () => {
  const [text, setText] = useState('')
  const [flash, setFlash] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const reading = useMemo(() => interpret(text), [text])
  const room = reading ? roomById(reading.room) : null

  const commit = () => {
    if (!reading) return
    reading.commit()
    setFlash(reading.preview)
    setText('')
    window.setTimeout(() => setFlash(''), 2200)
    inputRef.current?.focus()
  }

  return (
    <div className="relative">
      <div
        className="flex items-center gap-2 rounded-2xl border bg-panel/70 px-3 backdrop-blur-sm transition-colors"
        style={{ borderColor: room ? `${room.accent}55` : 'var(--color-line)' }}
      >
        <span className="text-lg" aria-hidden>
          {room?.icon ?? '✎'}
        </span>
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') setText('')
          }}
          placeholder="spent 12 lunch · 45m anatomy · bench 70 · ? renal clearance"
          aria-label="Quick capture"
          enterKeyHint="done"
          autoCapitalize="off"
          autoCorrect="off"
          className="min-h-[48px] w-full bg-transparent text-ink placeholder:text-ink-faint/70 outline-none"
        />
        {text && (
          <button
            onClick={commit}
            className="shrink-0 rounded-xl px-3 py-1.5 text-sm font-medium text-night transition-transform active:scale-95"
            style={{ background: room?.accent ?? 'var(--color-candle)' }}
          >
            Log
          </button>
        )}
      </div>

      {/* Live reading — the whole point is that you see where it goes first. */}
      {text.trim() && reading && (
        <p className="mt-1.5 px-3 text-xs" style={{ color: room?.accent }}>
          <span className="text-ink-faint">→ </span>
          {reading.preview}
          <span className="ml-2 text-ink-faint">press enter</span>
        </p>
      )}
      {!text && flash && (
        <p className="mt-1.5 px-3 text-xs text-ink-faint">✓ logged · {flash}</p>
      )}
    </div>
  )
}
