import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input } from '../ui/kit'
import { useSettings } from '../store/settings'
import { askConcierge, friendlyError, type ChatTurn } from './client'

const SUGGESTIONS = [
  'How am I actually doing this week?',
  'What should I do today?',
  'Where am I wasting money?',
  'What have I been avoiding?',
]

export const Concierge = () => {
  const apiKey = useSettings((s) => s.apiKey)
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [turns, streaming])

  const send = async (text: string) => {
    const msg = text.trim()
    if (!msg || streaming) return
    setError('')
    setDraft('')

    const history: ChatTurn[] = [...turns, { role: 'user', content: msg }]
    setTurns([...history, { role: 'assistant', content: '', actions: [] }])
    setStreaming(true)

    try {
      await askConcierge(apiKey, history, {
        onText: (delta) =>
          setTurns((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            next[next.length - 1] = { ...last, content: last.content + delta }
            return next
          }),
        onAction: (label) =>
          setTurns((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            next[next.length - 1] = { ...last, actions: [...(last.actions ?? []), label] }
            return next
          }),
      })
    } catch (e) {
      setError(friendlyError(e))
      setTurns((prev) => prev.slice(0, -1))
    } finally {
      setStreaming(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Open the concierge"
        className="no-print fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full text-2xl shadow-lg transition-transform active:scale-95"
        style={{
          background: 'linear-gradient(160deg, #f0b866, #d97b3f)',
          boxShadow: '0 0 30px -6px rgba(240,184,102,0.55)',
          bottom: 'calc(1.25rem + env(safe-area-inset-bottom))',
        }}
      >
        {open ? '✕' : '🕯️'}
      </button>

      {open && (
        <div
          className="no-print fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[80vh] w-full max-w-2xl flex-col rounded-t-3xl border border-line bg-panel/95 backdrop-blur-md sm:inset-x-auto sm:right-5 sm:bottom-24 sm:max-h-[70vh] sm:w-[420px] sm:rounded-3xl"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <header className="flex items-center gap-2 border-b border-line/70 px-4 py-3">
            <span className="candle-flicker text-lg">🕯️</span>
            <div className="flex-1">
              <p className="font-[family-name:var(--font-display)] text-sm text-candle">
                The Concierge
              </p>
              <p className="text-[11px] text-ink-faint">knows every room in the house</p>
            </div>
            {turns.length > 0 && (
              <button
                onClick={() => setTurns([])}
                className="text-xs text-ink-faint hover:text-ink"
              >
                clear
              </button>
            )}
          </header>

          {!apiKey ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-ink-dim">The concierge is asleep.</p>
              <p className="mx-auto mt-2 max-w-xs text-xs text-ink-faint">
                Add your Anthropic API key in the Keys & Backups room and it'll wake up knowing
                everything in the house.
              </p>
              <Link to="/settings" onClick={() => setOpen(false)}>
                <Button variant="solid" className="mt-4">
                  🗝️ Add key
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
                {turns.length === 0 && (
                  <div className="py-4">
                    <p className="mb-3 text-center text-xs text-ink-faint">
                      Ask anything, or tell it to add something to a room.
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          onClick={() => send(s)}
                          className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-dim transition-colors hover:border-candle/50 hover:text-candle"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {turns.map((t, i) => (
                  <div key={i} className={t.role === 'user' ? 'text-right' : ''}>
                    <div
                      className={`inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-left text-sm leading-relaxed ${
                        t.role === 'user'
                          ? 'bg-candle/15 text-ink'
                          : 'border border-line/60 bg-night/50 text-ink'
                      }`}
                    >
                      {t.content || (streaming && i === turns.length - 1 ? (
                        <span className="candle-flicker text-ink-faint">thinking…</span>
                      ) : null)}
                    </div>
                    {t.actions && t.actions.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {t.actions.map((a, j) => (
                          <span
                            key={j}
                            className="rounded-full border border-candle/40 bg-candle/10 px-2 py-0.5 text-[11px] text-candle"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {error && (
                  <p className="rounded-xl border border-red-900/50 bg-red-950/30 px-3 py-2 text-xs text-red-300">
                    {error}
                  </p>
                )}
              </div>

              <div className="flex gap-2 border-t border-line/70 p-3">
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send(draft)}
                  placeholder={streaming ? 'thinking…' : 'Ask, or tell it to add something…'}
                  disabled={streaming}
                />
                <Button variant="solid" disabled={streaming || !draft.trim()} onClick={() => send(draft)}>
                  ↑
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
