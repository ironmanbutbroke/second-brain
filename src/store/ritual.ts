import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { todayKey } from '../lib/dates'
import { logActivity } from './activity'

/**
 * The daily ritual: a short morning setup and an evening close-out.
 * One record per day, keyed by dayKey.
 */
export interface DayRitual {
  day: string
  /** the three things that matter today */
  focus: string[]
  /** which of them you actually did */
  doneFocus: string[]
  reflection: string
  tomorrowFirst: string
  morningDoneAt?: number
  eveningDoneAt?: number
}

interface RitualState {
  days: Record<string, DayRitual>
  get: (day?: string) => DayRitual
  setFocus: (focus: string[], day?: string) => void
  toggleFocusDone: (item: string, day?: string) => void
  completeMorning: (day?: string) => void
  setReflection: (text: string, day?: string) => void
  setTomorrowFirst: (text: string, day?: string) => void
  completeEvening: (day?: string) => void
}

const blank = (day: string): DayRitual => ({
  day,
  focus: [],
  doneFocus: [],
  reflection: '',
  tomorrowFirst: '',
})

export const useRitual = create<RitualState>()(
  persist(
    (set, get) => ({
      days: {},

      get: (day = todayKey()) => get().days[day] ?? blank(day),

      setFocus: (focus, day = todayKey()) =>
        set((s) => ({
          days: { ...s.days, [day]: { ...(s.days[day] ?? blank(day)), focus } },
        })),

      toggleFocusDone: (item, day = todayKey()) =>
        set((s) => {
          const d = s.days[day] ?? blank(day)
          const doneFocus = d.doneFocus.includes(item)
            ? d.doneFocus.filter((x) => x !== item)
            : [...d.doneFocus, item]
          return { days: { ...s.days, [day]: { ...d, doneFocus } } }
        }),

      completeMorning: (day = todayKey()) => {
        const d = get().days[day] ?? blank(day)
        set((s) => ({
          days: { ...s.days, [day]: { ...d, morningDoneAt: Date.now() } },
        }))
        logActivity('planning', 'set the day', d.focus.join(' · ') || 'morning ritual')
      },

      setReflection: (reflection, day = todayKey()) =>
        set((s) => ({
          days: { ...s.days, [day]: { ...(s.days[day] ?? blank(day)), reflection } },
        })),

      setTomorrowFirst: (tomorrowFirst, day = todayKey()) =>
        set((s) => ({
          days: { ...s.days, [day]: { ...(s.days[day] ?? blank(day)), tomorrowFirst } },
        })),

      completeEvening: (day = todayKey()) => {
        const d = get().days[day] ?? blank(day)
        set((s) => ({
          days: { ...s.days, [day]: { ...d, eveningDoneAt: Date.now() } },
        }))
        logActivity('planning', 'closed the day', d.reflection || 'evening ritual')
      },
    }),
    { name: 'house:ritual', version: 1 },
  ),
)

/** Recent reflections, newest first — feeds the digest. */
export const recentReflections = (days: Record<string, DayRitual>, n = 7) =>
  Object.values(days)
    .filter((d) => d.reflection.trim())
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, n)
    .map((d) => ({ day: d.day, reflection: d.reflection }))
