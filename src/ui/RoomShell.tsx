import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { RoomDef } from '../rooms/registry'

export const RoomShell = ({ room, children }: { room: RoomDef; children: ReactNode }) => (
  <div className="room-enter mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6">
    <header className="no-print mb-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-candle transition-colors mb-3"
      >
        ← back to the hall
      </Link>
      <div className="flex items-center gap-3">
        <span
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl"
          style={{ background: `${room.accent}1a`, boxShadow: `0 0 26px -8px ${room.accent}` }}
        >
          {room.icon}
        </span>
        <div className="min-w-0">
          <h1
            className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl leading-tight"
            style={{ color: room.accent }}
          >
            {room.name}
          </h1>
          <p className="text-sm text-ink-faint">{room.tagline}</p>
        </div>
      </div>
    </header>
    <div className="space-y-5">{children}</div>
  </div>
)
