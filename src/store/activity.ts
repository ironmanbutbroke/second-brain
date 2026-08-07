import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RoomId } from '../rooms/registry'

export interface ActivityEvent {
  room: RoomId
  action: string
  label: string
  at: number
}

interface ActivityState {
  /** rolling log, newest first, capped */
  log: ActivityEvent[]
  logActivity: (room: RoomId, action: string, label: string) => void
  lastByRoom: () => Partial<Record<RoomId, ActivityEvent>>
}

const LOG_CAP = 600

export const useActivity = create<ActivityState>()(
  persist(
    (set, get) => ({
      log: [],
      logActivity: (room, action, label) =>
        set((s) => ({
          log: [{ room, action, label, at: Date.now() }, ...s.log].slice(0, LOG_CAP),
        })),
      lastByRoom: () => {
        const out: Partial<Record<RoomId, ActivityEvent>> = {}
        for (const e of get().log) {
          if (!out[e.room]) out[e.room] = e
        }
        return out
      },
    }),
    { name: 'house:activity', version: 1 },
  ),
)

export const logActivity = (room: RoomId, action: string, label: string) =>
  useActivity.getState().logActivity(room, action, label)
