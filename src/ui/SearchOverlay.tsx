import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { groupHits, searchHouse } from '../lib/search'
import { setRoomTab } from './useRoomTab'

export const SearchOverlay = ({ onClose }: { onClose: () => void }) => {
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const groups = useMemo(() => groupHits(searchHouse(q)), [q])
  const total = groups.reduce((a, g) => a + g.items.length, 0)

  const go = (path: string, roomId: string, tab?: string) => {
    if (tab) setRoomTab(roomId, tab)
    onClose()
    navigate(path)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-night/80 px-4 pt-[10vh] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search the house"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line/70 px-4">
          <span className="text-ink-faint">🔍</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onClose()}
            placeholder="Search every room…"
            className="min-h-[52px] w-full bg-transparent text-ink placeholder:text-ink-faint outline-none"
          />
          <button onClick={onClose} className="shrink-0 text-sm text-ink-faint hover:text-ink">
            esc
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {q.trim().length < 2 && (
            <p className="px-3 py-6 text-center text-sm italic text-ink-faint">
              Type at least two letters. Everything in the house is searchable — tasks, lifts,
              books, cases, drugs, photos, money.
            </p>
          )}
          {q.trim().length >= 2 && total === 0 && (
            <p className="px-3 py-6 text-center text-sm italic text-ink-faint">
              Nothing in the house matches “{q.trim()}”.
            </p>
          )}
          {groups.map(({ room, items }) => (
            <div key={room.id} className="mb-2">
              <p
                className="px-3 py-1 text-[11px] uppercase tracking-wider"
                style={{ color: room.accent }}
              >
                {room.icon} {room.name}
              </p>
              <ul>
                {items.map((h, i) => (
                  <li key={`${room.id}-${i}`}>
                    <button
                      onClick={() => go(room.path, room.id, h.tab)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-panel-2"
                    >
                      <span className="shrink-0 text-sm">{h.icon}</span>
                      <span className="min-w-0 flex-1 truncate text-sm text-ink">{h.title}</span>
                      {h.detail && (
                        <span className="shrink-0 text-xs text-ink-faint">{h.detail}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
