import { useTodos } from '../store/todos'
import { habitStreak, usePlanning } from '../store/planning'
import { useDreams } from '../store/dreams'
import { isReminderDue, useUtility } from '../store/utility'
import { dueCards, useMedical } from '../store/medical'
import { daysBetween, todayKey } from '../lib/dates'
import type { RoomId } from '../rooms/registry'

/**
 * Spider-sense: what actually needs him right now.
 *
 * This has to stay honest to be worth anything — if it tingles every day it
 * becomes wallpaper and gets ignored. So it only fires on things that are
 * genuinely late or about to be lost: overdue tasks, reminders due today,
 * flashcards past due, a streak one day from breaking, a deadline inside
 * three days. A quiet Hall is a real signal too.
 */
export interface Tingle {
  id: string
  room: RoomId
  /** which tab in that room holds it */
  tab?: string
  text: string
  /** how loud — used to sort, and to decide the red */
  weight: number
}

export const spiderSense = (): Tingle[] => {
  const today = todayKey()
  const out: Tingle[] = []

  const overdue = useTodos.getState().todos.filter((t) => !t.done && t.day < today)
  if (overdue.length)
    out.push({
      id: 'overdue',
      room: 'todo',
      tab: 'left',
      text: `${overdue.length} task${overdue.length === 1 ? '' : 's'} overdue`,
      weight: 100 + overdue.length,
    })

  const due = useUtility.getState().reminders.filter((r) => isReminderDue(r, today))
  if (due.length)
    out.push({
      id: 'reminders',
      room: 'utility',
      tab: 'reminders',
      text:
        due.length === 1
          ? `${due[0].label} — due today`
          : `${due.length} reminders due today`,
      weight: 90 + due.length,
    })

  const cards = dueCards(useMedical.getState().cards, today)
  if (cards.length)
    out.push({
      id: 'cards',
      room: 'clinic',
      tab: 'cards',
      text: `${cards.length} flashcard${cards.length === 1 ? '' : 's'} due`,
      weight: 60 + Math.min(cards.length, 30),
    })

  // A streak only counts as urgent once it's worth protecting.
  for (const h of usePlanning.getState().habits) {
    if (h.archived || h.checks[today]) continue
    const streak = habitStreak(h)
    if (streak >= 3)
      out.push({
        id: `habit:${h.id}`,
        room: 'planning',
        tab: 'habits',
        text: `${h.name} — ${streak} day streak breaks tonight`,
        weight: 70 + streak,
      })
  }

  for (const g of useDreams.getState().goals) {
    if (g.achieved || !g.targetDate) continue
    const left = daysBetween(today, g.targetDate)
    if (left >= 0 && left <= 3)
      out.push({
        id: `goal:${g.id}`,
        room: 'dreams',
        tab: 'chasing',
        text: `"${g.title}" — ${left === 0 ? 'due today' : `${left}d left`}`,
        weight: 80 + (3 - left),
      })
  }

  return out.sort((a, b) => b.weight - a.weight)
}

/**
 * The home-screen badge on an installed iOS PWA. Same count the webs show, so
 * the icon and the Hall never disagree. Silently unsupported elsewhere.
 */
export const syncAppBadge = (count: number) => {
  const nav = navigator as Navigator & {
    setAppBadge?: (n?: number) => Promise<void>
    clearAppBadge?: () => Promise<void>
  }
  try {
    if (count > 0) void nav.setAppBadge?.(count)
    else void nav.clearAppBadge?.()
  } catch {
    // badge permission or an old browser — not worth surfacing
  }
}
