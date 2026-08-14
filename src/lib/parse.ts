import { useTodos } from '../store/todos'
import { usePlanning } from '../store/planning'
import { useStudy } from '../store/study'
import { useGym, type MealLabel } from '../store/gym'
import { useUtility } from '../store/utility'
import { useMedical } from '../store/medical'
import { addDays, dayKey, todayKey } from './dates'
import { fmtMoney } from './money'
import type { RoomId } from '../rooms/registry'

/**
 * Turns one typed line into an action in the right room. Pure pattern
 * matching — instant, offline, no API key. Every branch reuses an existing
 * store action, so there is no second way to mutate anything.
 */
export interface Interpretation {
  room: RoomId
  /** what will happen, shown live under the input before committing */
  preview: string
  commit: () => void
}

const num = (s: string) => Number(s.replace(/,/g, ''))

/** "3x8" / "3 x 8" → [3, 8] */
const setsReps = (s: string): [number, number] | null => {
  const m = s.match(/(\d+)\s*[x×]\s*(\d+)/i)
  return m ? [Number(m[1]), Number(m[2])] : null
}

export const interpret = (raw: string): Interpretation | null => {
  const text = raw.trim()
  if (!text) return null
  const lower = text.toLowerCase()

  const currency = useUtility.getState().currency
  const money = (n: number) => fmtMoney(n, currency)

  /* ---------------------------------------------------------- rabbit hole */
  // "? renal clearance"
  const hole = text.match(/^\?\s*(.+)$/)
  if (hole) {
    const topic = hole[1].trim()
    return {
      room: 'study',
      preview: `Rabbit hole · ${topic}`,
      commit: () => useStudy.getState().addRabbitHole(topic),
    }
  }

  /* ---------------------------------------------------------------- money */
  // "spent 12 lunch" | "-12 taxi" | "earned 50 freelance" | "+50 salary"
  const spent = lower.match(/^(?:spent|paid|bought)\s+([\d,.]+)\s*(.*)$/)
  const earned = lower.match(/^(?:earned|got|received|income)\s+([\d,.]+)\s*(.*)$/)
  const signed = text.match(/^([+-])\s*([\d,.]+)\s*(.*)$/)

  if (spent || (signed && signed[1] === '-')) {
    const amount = num(spent ? spent[1] : signed![2])
    const category = (spent ? spent[2] : signed![3]).trim() || 'uncategorized'
    if (amount > 0)
      return {
        room: 'utility',
        preview: `Money · spent ${money(amount)} on ${category}`,
        commit: () => useUtility.getState().addMoney('expense', amount, category),
      }
  }
  if (earned || (signed && signed[1] === '+')) {
    const amount = num(earned ? earned[1] : signed![2])
    const category = (earned ? earned[2] : signed![3]).trim() || 'uncategorized'
    if (amount > 0)
      return {
        room: 'utility',
        preview: `Money · earned ${money(amount)} from ${category}`,
        commit: () => useUtility.getState().addMoney('income', amount, category),
      }
  }

  /* ------------------------------------------------------------- reminder */
  // "remind me to take iron daily"
  const remind = lower.match(/^remind (?:me )?(?:to )?(.+?)(?:\s+(daily|every day|monthly))?$/)
  if (remind) {
    const label = remind[1].trim()
    const monthly = remind[2] === 'monthly'
    const isPill = /\b(pill|tablet|vitamin|iron|meds?|medicine|dose)\b/.test(label)
    return {
      room: 'utility',
      preview: `Reminder · ${label} (${monthly ? 'monthly' : 'daily'})`,
      commit: () =>
        useUtility.getState().addReminder({
          kind: isPill ? 'pill' : 'other',
          label,
          recurrence: monthly ? 'monthly' : 'daily',
          dayOfMonth: monthly ? new Date().getDate() : undefined,
          time: monthly ? undefined : '08:00',
        }),
    }
  }

  /* ------------------------------------------------------------- study log */
  // "45m anatomy" | "studied 45 min pharm" | "study 1h physiology"
  const study = lower.match(
    /^(?:studied|study|revised|revision)?\s*(\d+)\s*(m|min|mins|minutes|h|hr|hrs|hours)\b\s*(?:of\s+)?(.*)$/,
  )
  if (study) {
    const n = Number(study[1])
    const minutes = /^h/.test(study[2]) ? n * 60 : n
    const subject = study[3].trim()
    if (subject)
      return {
        room: 'study',
        preview: `Study · ${minutes} min on ${subject}`,
        commit: () => useStudy.getState().logSession(subject, minutes),
      }
  }

  /* ------------------------------------------------------------------ meal */
  // "lunch: rice, chicken" | "ate eggs, toast" | "breakfast eggs"
  const mealNamed = lower.match(/^(breakfast|lunch|dinner|snack)\b[:,-]?\s*(.+)$/)
  const ate = lower.match(/^(?:ate|eating|had)\s+(.+)$/)
  if (mealNamed || ate) {
    const label = (mealNamed
      ? mealNamed[1][0].toUpperCase() + mealNamed[1].slice(1)
      : 'Snack') as MealLabel
    const items = (mealNamed ? mealNamed[2] : ate![1])
      .split(/,| and /)
      .map((x) => x.trim())
      .filter(Boolean)
    if (items.length)
      return {
        room: 'gym',
        preview: `Meal · ${label}: ${items.join(', ')}`,
        commit: () =>
          useGym.getState().addMeal(label, new Date().toTimeString().slice(0, 5), items),
      }
  }

  /* ------------------------------------------------------------------ lift */
  // "bench 70" | "bench press 70kg 3x8" — only if the exercise already exists
  const lift = lower.match(/^(.+?)\s+([\d.]+)\s*(?:kg)?\b\s*(.*)$/)
  if (lift) {
    const nameGuess = lift[1].trim()
    const weight = Number(lift[2])
    const exercises = useGym.getState().exercises
    const match =
      exercises.find((e) => e.name.toLowerCase() === nameGuess) ??
      exercises.find((e) => e.name.toLowerCase().includes(nameGuess))
    if (match && weight > 0) {
      const sr = setsReps(lift[3])
      return {
        room: 'gym',
        preview: `Gym · ${match.name} → ${weight}kg${sr ? ` ${sr[0]}×${sr[1]}` : ''}`,
        commit: () => {
          const g = useGym.getState()
          if (sr) g.updateExercise(match.id, { sets: sr[0], reps: sr[1] })
          g.setExerciseWeight(match.id, weight)
        },
      }
    }
  }

  /* ----------------------------------------------------------------- habit */
  // typing a habit's name (or "read 20 pages" when that's the habit) ticks it
  const habits = usePlanning.getState().habits.filter((h) => !h.archived)
  const habitHit =
    habits.find((h) => h.name.toLowerCase() === lower) ??
    habits.find((h) => lower.includes(h.name.toLowerCase()) && h.name.length >= 4)
  if (habitHit) {
    const done = !!habitHit.checks[todayKey()]
    return {
      room: 'planning',
      preview: done ? `Habit · ${habitHit.name} already ticked today` : `Habit · tick ${habitHit.name}`,
      commit: () => {
        if (!done) usePlanning.getState().toggleHabitDay(habitHit.id, todayKey())
      },
    }
  }

  /* ------------------------------------------------------------- flashcard */
  // "card Anatomy: brachial plexus roots / C5-T1"
  const card = text.match(/^card\s+([^:]+):\s*(.+?)\s*\/\s*(.+)$/i)
  if (card) {
    const [, deck, front, back] = card
    return {
      room: 'clinic',
      preview: `Flashcard · ${deck.trim()} — ${front.trim()}`,
      commit: () => useMedical.getState().addCard(deck.trim(), front.trim(), back.trim()),
    }
  }

  /* ------------------------------------------------------------------ case */
  // "case 34F chest pain"
  const kase = text.match(/^case\s+(.+)$/i)
  if (kase) {
    const complaint = kase[1].trim()
    return {
      room: 'clinic',
      preview: `Case file · ${complaint}`,
      commit: () => useMedical.getState().addCase(complaint),
    }
  }

  /* ------------------------------------------------------------------ task */
  const tomorrow = lower.match(/^(?:tomorrow|tmr)\b[:,-]?\s*(.+)$/)
  if (tomorrow) {
    const t = text.slice(text.length - tomorrow[1].length).trim()
    return {
      room: 'todo',
      preview: `Task tomorrow · ${t}`,
      commit: () => useTodos.getState().addTodo(t, 'med', dayKey(addDays(new Date(), 1))),
    }
  }

  const explicit = text.match(/^(?:todo|task)\b[:,-]?\s*(.+)$/i)
  const body = explicit ? explicit[1].trim() : text
  const high = /\b(urgent|asap|important)\b/i.test(body)

  return {
    room: 'todo',
    preview: `Task today · ${body}`,
    commit: () => useTodos.getState().addTodo(body, high ? 'high' : 'med'),
  }
}
