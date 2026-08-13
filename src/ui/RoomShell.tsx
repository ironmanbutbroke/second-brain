import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { RoomDef } from '../rooms/registry'
import { Tabs, type TabDef } from './Tabs'
import { useRoomTab } from './useRoomTab'

export const RoomShell = ({ room, children }: { room: RoomDef; children: ReactNode }) => (
  <div className="room-enter mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6">
    <RoomHeader room={room} />
    <div className="space-y-5">{children}</div>
  </div>
)

const RoomHeader = ({ room }: { room: RoomDef }) => (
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
      <div className="min-w-0">
        <h1
          className="font-[family-name:var(--font-display)] text-2xl leading-tight sm:text-3xl"
          style={{ color: room.accent }}
        >
          {room.name}
        </h1>
        <p className="text-sm text-ink-faint">{room.tagline}</p>
      </div>
    </div>
  </header>
)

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
    <div className="room-enter mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6">
      <RoomHeader room={room} />
      <Tabs tabs={tabs} active={active} onChange={setActive} accent={room.accent} />
      <div key={active} className="room-enter space-y-5">
        {children(active)}
      </div>
    </div>
  )
}
