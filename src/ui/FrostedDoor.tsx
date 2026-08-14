import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSettings } from '../store/settings'
import type { RoomDef } from '../rooms/registry'

/**
 * The Clinic's door in the Hall. Not a card — a pane of frosted glass with
 * cold light behind it and your name etched on the front. Tapping it opens
 * the door before it walks you in.
 */
export const FrostedDoor = ({
  room,
  last,
  badge,
}: {
  room: RoomDef
  last?: { action: string; label: string }
  badge?: number
}) => {
  const ownerName = useSettings((s) => s.ownerName)
  const [opening, setOpening] = useState(false)
  const navigate = useNavigate()

  const open = () => {
    setOpening(true)
    window.setTimeout(() => navigate(room.path), 380)
  }

  return (
    <button
      onClick={open}
      aria-label={`Open ${room.name}`}
      className={`group relative overflow-hidden rounded-2xl border text-left ${opening ? 'door-opening' : ''}`}
      style={{
        borderColor: `${room.accent}44`,
        background: 'linear-gradient(160deg, rgba(190,225,235,0.13), rgba(120,160,175,0.05) 55%, rgba(20,30,34,0.35))',
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.16), 0 12px 34px -18px #000, 0 0 40px -22px ${room.accent}`,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      {/* cold light bleeding out from the room behind the glass */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(120% 70% at 50% 120%, ${room.accent}33, transparent 62%)`,
        }}
      />
      {/* the vertical seam of light where the door meets the frame */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-3 left-0 w-px"
        style={{ background: `linear-gradient(transparent, ${room.accent}88, transparent)` }}
      />

      <div className="relative flex h-full flex-col p-4">
        <div className="flex items-start justify-between">
          <span className="text-2xl opacity-80">{room.icon}</span>
          {badge !== undefined && badge > 0 && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-medium text-night"
              style={{ background: room.accent }}
            >
              {badge} due
            </span>
          )}
        </div>

        {/* etched lettering — light with an inset shadow, the way glass is cut */}
        <div className="etched mt-3 border-y border-white/[0.10] py-2">
          <p className="text-[13px] uppercase tracking-[0.20em] text-white/75">
            {ownerName ? `${ownerName}, M.D.` : 'Your name, M.D.'}
          </p>
          <p className="mt-0.5 text-[9px] uppercase tracking-[0.30em] text-white/40">
            Diagnostic Medicine
          </p>
        </div>

        <p className="mt-2 text-[11px] leading-snug text-ink-dim">
          {last ? (
            <>
              {last.action} · <span className="text-ink-faint">{last.label}</span>
            </>
          ) : ownerName ? (
            <span className="italic text-ink-faint">nobody's been in yet</span>
          ) : (
            <span className="italic text-ink-faint">
              set your name in keys &amp; backups to get it on the door
            </span>
          )}
        </p>
      </div>
    </button>
  )
}
