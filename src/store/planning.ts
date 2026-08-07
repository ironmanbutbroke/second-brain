import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { dayKey, daysBetween, lastNDayKeys, todayKey } from '../lib/dates'
import { logActivity } from './activity'

export type PlanScope = 'day' | 'week' | 'month'

export interface PlanItem {
  id: string
  scope: PlanScope
  /** dayKey / weekKey / monthKey depending on scope */
  period: string
  text: string
  done: boolean
  createdAt: number
}

export interface Habit {
  id: string
  name: string
  emoji: string
  /** target check-ins per week */
  targetPerWeek: number
  /** dayKey -> checked */
  checks: Record<string, true>
  createdAt: number
  archived?: boolean
}

interface PlanningState {
  plans: PlanItem[]
  habits: Habit[]
  addPlan: (scope: PlanScope, period: string, text: string) => void
  togglePlan: (id: string) => void
  removePlan: (id: string) => void
  addHabit: (name: string, emoji: string, targetPerWeek: number) => void
  toggleHabitDay: (id: string, day: string) => void
  archiveHabit: (id: string) => void
  removeHabit: (id: string) => void
}

export const usePlanning = create<PlanningState>()(
  persist(
    (set, get) => ({
      plans: [],
      habits: [],
      addPlan: (scope, period, text) => {
        set((s) => ({
          plans: [...s.plans, { id: uid(), scope, period, text, done: false, createdAt: Date.now() }],
        }))
        logActivity('planning', `planned (${scope})`, text)
      },
      togglePlan: (id) => {
        const p = get().plans.find((x) => x.id === id)
        set((s) => ({ plans: s.plans.map((x) => (x.id === id ? { ...x, done: !x.done } : x)) }))
        if (p && !p.done) logActivity('planning', 'plan achieved', p.text)
      },
      removePlan: (id) => set((s) => ({ plans: s.plans.filter((x) => x.id !== id) })),
      addHabit: (name, emoji, targetPerWeek) => {
        set((s) => ({
          habits: [
            ...s.habits,
            { id: uid(), name, emoji, targetPerWeek, checks: {}, createdAt: Date.now() },
          ],
        }))
        logActivity('planning', 'new habit', name)
      },
      toggleHabitDay: (id, day) => {
        const h = get().habits.find((x) => x.id === id)
        set((s) => ({
          habits: s.habits.map((x) => {
            if (x.id !== id) return x
            const checks = { ...x.checks }
            if (checks[day]) delete checks[day]
            else checks[day] = true
            return { ...x, checks }
          }),
        }))
        if (h && !h.checks[day] && day === todayKey()) logActivity('planning', 'habit done', h.name)
      },
      archiveHabit: (id) =>
        set((s) => ({ habits: s.habits.map((x) => (x.id === id ? { ...x, archived: !x.archived } : x)) })),
      removeHabit: (id) => set((s) => ({ habits: s.habits.filter((x) => x.id !== id) })),
    }),
    { name: 'house:planning', version: 1 },
  ),
)

/** Consecutive days checked, counting back from today (or yesterday if today unchecked) */
export const habitStreak = (h: Habit): number => {
  const days = lastNDayKeys(365).reverse() // today first
  let streak = 0
  let i = 0
  if (!h.checks[days[0]]) i = 1 // allow today to be pending
  for (; i < days.length; i++) {
    if (h.checks[days[i]]) streak++
    else break
  }
  return streak
}

/** How many days the habit has existed (at least 1). */
export const habitAgeDays = (h: Habit): number =>
  Math.max(1, daysBetween(dayKey(new Date(h.createdAt)), todayKey()) + 1)

/**
 * Success rate vs target over the last n days — but never measured over a
 * window longer than the habit has existed, so a habit created today isn't
 * reported as failing thirteen days it was never alive for.
 */
export const habitRate = (h: Habit, nDays = 14): number => {
  const window = Math.min(nDays, habitAgeDays(h))
  const days = lastNDayKeys(window)
  const done = days.filter((d) => h.checks[d]).length
  const expected = (h.targetPerWeek / 7) * window
  if (expected <= 0) return 1
  return Math.min(1, done / expected)
}
