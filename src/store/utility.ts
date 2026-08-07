import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { monthKey, todayKey } from '../lib/dates'
import { logActivity } from './activity'

export type ReminderKind = 'pill' | 'subscription' | 'other'
/** daily = every day; monthly = on dayOfMonth; once = on the given date */
export type Recurrence = 'daily' | 'monthly' | 'once'

export interface Reminder {
  id: string
  kind: ReminderKind
  label: string
  recurrence: Recurrence
  /** for monthly: 1-31 */
  dayOfMonth?: number
  /** for once: dayKey */
  date?: string
  /** for daily: "08:00" */
  time?: string
  /** for subscriptions */
  amount?: number
  /** dayKey -> handled */
  doneOn: Record<string, true>
  createdAt: number
}

export type MoneyKind = 'income' | 'expense'

export interface MoneyEntry {
  id: string
  kind: MoneyKind
  amount: number
  category: string
  note: string
  day: string
  at: number
}

interface UtilityState {
  reminders: Reminder[]
  money: MoneyEntry[]
  currency: string
  setCurrency: (c: string) => void
  addReminder: (r: Omit<Reminder, 'id' | 'doneOn' | 'createdAt'>) => void
  updateReminder: (id: string, patch: Partial<Reminder>) => void
  markReminderDone: (id: string, day?: string) => void
  removeReminder: (id: string) => void
  addMoney: (kind: MoneyKind, amount: number, category: string, note?: string, day?: string) => void
  removeMoney: (id: string) => void
}

export const useUtility = create<UtilityState>()(
  persist(
    (set, get) => ({
      reminders: [],
      money: [],
      currency: '$',
      setCurrency: (c) => set({ currency: c }),
      addReminder: (r) => {
        set((s) => ({
          reminders: [{ ...r, id: uid(), doneOn: {}, createdAt: Date.now() }, ...s.reminders],
        }))
        logActivity('utility', 'new reminder', r.label)
      },
      updateReminder: (id, patch) =>
        set((s) => ({ reminders: s.reminders.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      markReminderDone: (id, day = todayKey()) => {
        const r = get().reminders.find((x) => x.id === id)
        set((s) => ({
          reminders: s.reminders.map((x) => {
            if (x.id !== id) return x
            const doneOn = { ...x.doneOn }
            if (doneOn[day]) delete doneOn[day]
            else doneOn[day] = true
            return { ...x, doneOn }
          }),
        }))
        if (r && !r.doneOn[day]) logActivity('utility', 'handled', r.label)
      },
      removeReminder: (id) => set((s) => ({ reminders: s.reminders.filter((x) => x.id !== id) })),
      addMoney: (kind, amount, category, note = '', day = todayKey()) => {
        set((s) => ({
          money: [
            { id: uid(), kind, amount, category, note, day, at: Date.now() },
            ...s.money,
          ],
        }))
        logActivity('utility', kind === 'income' ? 'income logged' : 'spent', `${category} ${amount}`)
      },
      removeMoney: (id) => set((s) => ({ money: s.money.filter((x) => x.id !== id) })),
    }),
    { name: 'house:utility', version: 1 },
  ),
)

/** Is this reminder due on the given day (and not yet handled)? */
export const isReminderDue = (r: Reminder, day = todayKey()): boolean => {
  if (r.doneOn[day]) return false
  if (r.recurrence === 'daily') return true
  if (r.recurrence === 'once') return !!r.date && r.date <= day
  // monthly
  const dom = Number(day.slice(8, 10))
  return r.dayOfMonth === dom
}

export const monthTotals = (entries: MoneyEntry[], mk = monthKey()) => {
  const inMonth = entries.filter((e) => e.day.startsWith(mk))
  const income = inMonth.filter((e) => e.kind === 'income').reduce((a, e) => a + e.amount, 0)
  const expense = inMonth.filter((e) => e.kind === 'expense').reduce((a, e) => a + e.amount, 0)
  return { income, expense, net: income - expense, count: inMonth.length }
}

export const monthlySubscriptionCost = (reminders: Reminder[]): number =>
  reminders
    .filter((r) => r.kind === 'subscription' && typeof r.amount === 'number')
    .reduce((a, r) => a + (r.amount ?? 0), 0)
