import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { RoomDef } from '../rooms/registry'
import { Tabs, type TabDef } from './Tabs'
import { useRoomTab } from './useRoomTab'
import { useSettings } from '../store/settings'

/**
 * Each room's own light. A fixed wash behind the content so the Clinic feels
 * fluorescent, the Library papery and the Gym hot — the accent alone was doing
 * all that work and doing it thinly.
 *
 * Sits at z-0, not a negative z-index: `html` paints its own background, so
 * anything behind that never shows at all. Content is lifted to z-10 instead.
 */
const Atmosphere = ({ room }: { room: RoomDef }) =>
  room.atmosphere ? (
    <div
      aria-hidden
      className="no-print pointer-events-none fixed inset-0 z-0"
      style={{ background: room.atmosphere }}
    />
  ) : null

export const RoomShell = ({ room, children }: { room: RoomDef; children: ReactNode }) => (
  <div className="room-enter mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6">
    <Atmosphere room={room} />
    <RoomHeader room={room} />
    <div className="space-y-5">{children}</div>
  </div>
)

const RoomHeader = ({ room }: { room: RoomDef }) => {
  const ownerName = useSettings((s) => s.ownerName)
  const frosted = room.door === 'frosted'

  return (
    <header className="no-print mb-6">
      <Link
        to="/"
        className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-faint transition-colors hover:text-candle"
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
        <div className="min-w-0 flex-1">
          <h1
            className="font-[family-name:var(--font-display)] text-2xl leading-tight sm:text-3xl"
            style={{ color: room.accent }}
          >
            {room.name}
          </h1>
          <p className="text-sm text-ink-faint">{room.tagline}</p>
        </div>
        {/* the door's plaque comes inside with you */}
        {frosted && (
          <div className="etched hidden shrink-0 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-right backdrop-blur-md sm:block">
            <p className="text-[11px] uppercase tracking-[0.22em] text-white/70">
              {ownerName || 'You'}, M.D.
            </p>
            <p className="text-[9px] uppercase tracking-[0.28em] text-white/40">
              Diagnostic Medicine
            </p>
          </div>
        )}
      </div>
    </header>
  )
}

/**
 * A room split into tabs. Only the active tab's content is rendered, and the
 * choice is remembered so you come back to where you were.
 */
export const TabbedRoom = ({
  room,
  tabs,
  children,
}: {
  room: RoomDef
  tabs: TabDef[]
  children: (activeTab: string) => ReactNode
}) => {
  const [active, setActive] = useRoomTab(room.id, tabs)

  return (
    <div className="room-enter relative z-10 mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6">
      <Atmosphere room={room} />
      <RoomHeader room={room} />
      <Tabs tabs={tabs} active={active} onChange={setActive} accent={room.accent} />
      <div key={active} className="room-enter space-y-5">
        {children(active)}
      </div>
    </div>
  )
}
