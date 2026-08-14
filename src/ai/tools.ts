import type Anthropic from '@anthropic-ai/sdk'
import { useTodos, type Priority } from '../store/todos'
import { usePlanning } from '../store/planning'
import { useStudy, type HolePriority } from '../store/study'
import { useWork } from '../store/work'
import { useGym, type MealLabel } from '../store/gym'
import { useDreams } from '../store/dreams'
import { useUtility, type MoneyKind, type Recurrence, type ReminderKind } from '../store/utility'
import { useMedical, type RefKind } from '../store/medical'
import { monthKey, todayKey, weekKey } from '../lib/dates'

/**
 * Tools the concierge can use to actually change things in the house.
 * Each returns a short confirmation string that goes back to the model,
 * plus a `label` the UI shows as a chip so the user sees what happened.
 */
export interface ToolOutcome {
  label: string
  result: string
}

type Executor = (input: Record<string, unknown>) => ToolOutcome

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : fallback
}

export const TOOL_DEFS: Anthropic.Beta.Messages.BetaToolUnion[] = [
  {
    name: 'add_todo',
    description:
      "Add a task to the To-Do Room for a given day. Use when the user says they need to do something. Defaults to today.",
    input_schema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The task, phrased as an action' },
        priority: { type: 'string', enum: ['low', 'med', 'high'] },
        day: { type: 'string', description: 'Day in YYYY-MM-DD form. Omit for today.' },
      },
      required: ['text'],
    },
  },
  {
    name: 'add_habit',
    description: 'Create a habit in the Planning Room to track daily/weekly.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        emoji: { type: 'string', description: 'A single emoji for the habit' },
        target_per_week: { type: 'number', description: '1-7, how many days per week' },
      },
      required: ['name'],
    },
  },
  {
    name: 'log_habit',
    description: "Mark an existing habit as done for today. Match on the habit's name.",
    input_schema: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    },
  },
  {
    name: 'add_plan',
    description: 'Add an item to the daily, weekly, or monthly plan.',
    input_schema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        scope: { type: 'string', enum: ['day', 'week', 'month'] },
      },
      required: ['text', 'scope'],
    },
  },
  {
    name: 'add_rabbit_hole',
    description:
      'Park a topic the user wants to go deep on later, in the Study room. Priority sets how big the topic is: high = a major subject worth real time, med = good to learn, low = a small curiosity.',
    input_schema: {
      type: 'object',
      properties: {
        topic: { type: 'string' },
        priority: { type: 'string', enum: ['high', 'med', 'low'] },
        note: { type: 'string' },
      },
      required: ['topic'],
    },
  },
  {
    name: 'add_reading',
    description: 'Add an article, book, paper or video to the reading list.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        kind: { type: 'string', enum: ['article', 'book', 'paper', 'video'] },
        url: { type: 'string' },
      },
      required: ['title'],
    },
  },
  {
    name: 'log_study',
    description: 'Log a completed study session (subject + minutes).',
    input_schema: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        minutes: { type: 'number' },
        notes: { type: 'string' },
      },
      required: ['subject', 'minutes'],
    },
  },
  {
    name: 'add_project',
    description: 'Add a project to the Workshop.',
    input_schema: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    },
  },
  {
    name: 'update_project',
    description:
      'Update an existing project by name — set status, progress percentage, or the next action.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Existing project name to match' },
        status: { type: 'string', enum: ['idea', 'active', 'paused', 'done'] },
        progress: { type: 'number', description: '0-100' },
        next_action: { type: 'string' },
      },
      required: ['name'],
    },
  },
  {
    name: 'log_lift',
    description: 'Log a set in the Gym Room: exercise, weight in kg, sets, reps.',
    input_schema: {
      type: 'object',
      properties: {
        exercise: { type: 'string' },
        weight: { type: 'number' },
        sets: { type: 'number' },
        reps: { type: 'number' },
      },
      required: ['exercise', 'weight'],
    },
  },
  {
    name: 'add_goal',
    description: 'Add a future achievement to the Trophy Room.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        why: { type: 'string', description: 'Why it matters to them' },
        target_date: { type: 'string', description: 'YYYY-MM-DD' },
      },
      required: ['title'],
    },
  },
  {
    name: 'add_reminder',
    description:
      'Add a reminder in the Utility Room — pills (usually daily), subscriptions (monthly, with an amount), or other.',
    input_schema: {
      type: 'object',
      properties: {
        label: { type: 'string' },
        kind: { type: 'string', enum: ['pill', 'subscription', 'other'] },
        recurrence: { type: 'string', enum: ['daily', 'monthly', 'once'] },
        day_of_month: { type: 'number', description: '1-31, for monthly' },
        date: { type: 'string', description: 'YYYY-MM-DD, for once' },
        time: { type: 'string', description: 'HH:MM, for daily' },
        amount: { type: 'number', description: 'Monthly cost, for subscriptions' },
      },
      required: ['label', 'kind', 'recurrence'],
    },
  },
  {
    name: 'log_meal',
    description:
      'Record a meal in the Gym Room meals table — what they ate and when. Use when they mention food they have eaten.',
    input_schema: {
      type: 'object',
      properties: {
        label: { type: 'string', enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'] },
        items: { type: 'array', items: { type: 'string' }, description: 'The foods eaten' },
        time: { type: 'string', description: 'HH:MM. Omit for now.' },
      },
      required: ['label', 'items'],
    },
  },
  {
    name: 'set_exercise_weight',
    description:
      "Update the working weight on an existing exercise in the gym table (matched by name). This also records it in the lift history, so use it when they say they lifted something.",
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Existing exercise name to match' },
        weight: { type: 'number', description: 'Working weight in kg' },
      },
      required: ['name', 'weight'],
    },
  },
  {
    name: 'add_money_entry',
    description: 'Log money in or out.',
    input_schema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['income', 'expense'] },
        amount: { type: 'number' },
        category: { type: 'string' },
        note: { type: 'string' },
      },
      required: ['kind', 'amount', 'category'],
    },
  },
  {
    name: 'add_flashcard',
    description:
      'Add a spaced-repetition flashcard to a deck in the Diagnostics room. Use this when they are studying medicine and something is worth remembering. Keep the front to ONE question — a card that asks two things is a card they will keep missing.',
    input_schema: {
      type: 'object',
      properties: {
        deck: { type: 'string', description: 'Anatomy, Pharm, Path, Micro…' },
        front: { type: 'string', description: 'The question or prompt' },
        back: { type: 'string', description: 'The answer' },
      },
      required: ['deck', 'front', 'back'],
    },
  },
  {
    name: 'add_case',
    description:
      'Open a case file in the Diagnostics room, optionally with a starting differential list to rank and work through.',
    input_schema: {
      type: 'object',
      properties: {
        complaint: { type: 'string', description: 'Presenting complaint' },
        one_liner: { type: 'string', description: 'e.g. "34F, 3 days of pleuritic chest pain"' },
        differentials: {
          type: 'array',
          items: { type: 'string' },
          description: 'Most likely first',
        },
      },
      required: ['complaint'],
    },
  },
  {
    name: 'add_reference',
    description:
      'Add a drug or condition to their personal reference in the Diagnostics room.',
    input_schema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['drug', 'condition'] },
        name: { type: 'string' },
        category: { type: 'string', description: 'Drug class or body system' },
        mechanism: { type: 'string' },
        indications: { type: 'string' },
        adverse: { type: 'string' },
        notes: { type: 'string' },
      },
      required: ['kind', 'name'],
    },
  },
]

const findByName = <T extends { name?: string; title?: string }>(
  items: T[],
  needle: string,
): T | undefined => {
  const n = needle.trim().toLowerCase()
  return (
    items.find((x) => (x.name ?? x.title ?? '').toLowerCase() === n) ??
    items.find((x) => (x.name ?? x.title ?? '').toLowerCase().includes(n))
  )
}

export const EXECUTORS: Record<string, Executor> = {
  add_todo: (i) => {
    const text = str(i.text)
    const priority = (['low', 'med', 'high'] as Priority[]).includes(i.priority as Priority)
      ? (i.priority as Priority)
      : 'med'
    useTodos.getState().addTodo(text, priority, str(i.day) || todayKey())
    return { label: `✅ task: ${text}`, result: `Added task "${text}" (${priority}).` }
  },

  add_habit: (i) => {
    const name = str(i.name)
    usePlanning.getState().addHabit(name, str(i.emoji, '🔥').slice(0, 2), num(i.target_per_week, 7))
    return { label: `🗓️ habit: ${name}`, result: `Created habit "${name}".` }
  },

  log_habit: (i) => {
    const { habits, toggleHabitDay } = usePlanning.getState()
    const h = findByName(habits, str(i.name))
    if (!h) return { label: `⚠️ no habit "${str(i.name)}"`, result: `No habit matching "${str(i.name)}". Existing: ${habits.map((x) => x.name).join(', ') || 'none'}.` }
    if (h.checks[todayKey()]) return { label: `🗓️ ${h.name} already done`, result: `"${h.name}" was already checked for today.` }
    toggleHabitDay(h.id, todayKey())
    return { label: `🗓️ ${h.name} ✓`, result: `Checked off "${h.name}" for today.` }
  },

  add_plan: (i) => {
    const text = str(i.text)
    const scope = str(i.scope, 'day') as 'day' | 'week' | 'month'
    const period = scope === 'day' ? todayKey() : scope === 'week' ? weekKey() : monthKey()
    usePlanning.getState().addPlan(scope, period, text)
    return { label: `🗓️ ${scope} plan: ${text}`, result: `Added to the ${scope} plan: "${text}".` }
  },

  add_rabbit_hole: (i) => {
    const topic = str(i.topic)
    const p = str(i.priority, 'med')
    const priority: HolePriority = p === 'high' || p === 'low' ? p : 'med'
    useStudy.getState().addRabbitHole(topic, priority, str(i.note) || undefined)
    return { label: `📚 rabbit hole: ${topic}`, result: `Parked "${topic}" (${priority}).` }
  },

  add_reading: (i) => {
    const title = str(i.title)
    const kind = str(i.kind, 'article') as 'article' | 'book' | 'paper' | 'video'
    useStudy.getState().addReading(title, kind, str(i.url) || undefined)
    return { label: `📚 to read: ${title}`, result: `Added "${title}" to the reading list.` }
  },

  log_study: (i) => {
    const subject = str(i.subject)
    const minutes = num(i.minutes)
    useStudy.getState().logSession(subject, minutes, str(i.notes))
    return { label: `📚 ${minutes}m ${subject}`, result: `Logged ${minutes} minutes on "${subject}".` }
  },

  add_project: (i) => {
    const name = str(i.name)
    useWork.getState().addProject(name)
    return { label: `🛠️ project: ${name}`, result: `Created project "${name}".` }
  },

  update_project: (i) => {
    const { projects, updateProject } = useWork.getState()
    const p = findByName(projects, str(i.name))
    if (!p) return { label: `⚠️ no project "${str(i.name)}"`, result: `No project matching "${str(i.name)}". Existing: ${projects.map((x) => x.name).join(', ') || 'none'}.` }
    const patch: Record<string, unknown> = {}
    if (i.status) patch.status = i.status
    if (i.progress !== undefined) patch.progress = Math.max(0, Math.min(100, num(i.progress)))
    if (i.next_action !== undefined) patch.nextAction = str(i.next_action)
    updateProject(p.id, patch)
    return { label: `🛠️ updated ${p.name}`, result: `Updated "${p.name}": ${JSON.stringify(patch)}.` }
  },

  log_lift: (i) => {
    const exercise = str(i.exercise)
    const weight = num(i.weight)
    const sets = num(i.sets, 3)
    const reps = num(i.reps, 8)
    useGym.getState().logLift(exercise, weight, sets, reps)
    return {
      label: `🏋️ ${exercise} ${weight}kg`,
      result: `Logged ${exercise} at ${weight}kg for ${sets}×${reps}.`,
    }
  },

  add_goal: (i) => {
    const title = str(i.title)
    useDreams.getState().addGoal(title, str(i.why), str(i.target_date) || undefined)
    return { label: `🏆 goal: ${title}`, result: `Added goal "${title}".` }
  },

  add_reminder: (i) => {
    const label = str(i.label)
    useUtility.getState().addReminder({
      label,
      kind: str(i.kind, 'other') as ReminderKind,
      recurrence: str(i.recurrence, 'daily') as Recurrence,
      dayOfMonth: i.day_of_month !== undefined ? num(i.day_of_month) : undefined,
      date: str(i.date) || undefined,
      time: str(i.time) || undefined,
      amount: i.amount !== undefined ? num(i.amount) : undefined,
    })
    return { label: `🔔 reminder: ${label}`, result: `Added reminder "${label}".` }
  },

  log_meal: (i) => {
    const label = str(i.label, 'Snack') as MealLabel
    const items = Array.isArray(i.items) ? i.items.map((x) => String(x)).filter(Boolean) : []
    if (items.length === 0) return { label: '⚠️ no food listed', result: 'No food items were given.' }
    const time = /^\d{2}:\d{2}$/.test(str(i.time))
      ? str(i.time)
      : new Date().toTimeString().slice(0, 5)
    useGym.getState().addMeal(label, time, items)
    return { label: `🍽️ ${label}: ${items.join(', ')}`, result: `Logged ${label} at ${time}.` }
  },

  set_exercise_weight: (i) => {
    const { exercises, setExerciseWeight } = useGym.getState()
    const ex = findByName(exercises, str(i.name))
    if (!ex)
      return {
        label: `⚠️ no exercise "${str(i.name)}"`,
        result: `No exercise matching "${str(i.name)}". Existing: ${exercises.map((x) => x.name).join(', ') || 'none'}.`,
      }
    const w = num(i.weight)
    setExerciseWeight(ex.id, w)
    return { label: `🏋️ ${ex.name} → ${w}kg`, result: `Set ${ex.name} to ${w}kg and logged it.` }
  },

  add_money_entry: (i) => {
    const kind = str(i.kind, 'expense') as MoneyKind
    const amount = num(i.amount)
    const category = str(i.category, 'uncategorized')
    useUtility.getState().addMoney(kind, amount, category, str(i.note))
    return {
      label: `${kind === 'income' ? '💰' : '💸'} ${amount} ${category}`,
      result: `Logged ${kind} of ${amount} in "${category}".`,
    }
  },

  add_flashcard: (i) => {
    const deck = str(i.deck, 'General')
    const front = str(i.front)
    useMedical.getState().addCard(deck, front, str(i.back))
    return { label: `🃏 ${deck}: ${front}`, result: `Added a card to ${deck}, due today.` }
  },

  add_case: (i) => {
    const complaint = str(i.complaint)
    const m = useMedical.getState()
    m.addCase(complaint)
    const created = useMedical.getState().cases[0]
    const oneLiner = str(i.one_liner)
    if (oneLiner) m.updateCase(created.id, { oneLiner })
    const diffs = Array.isArray(i.differentials) ? i.differentials : []
    for (const d of diffs) {
      const name = str(d)
      if (name) useMedical.getState().addDifferential(created.id, name)
    }
    return {
      label: `🧾 case: ${complaint}`,
      result: `Opened case "${complaint}" with ${diffs.length} differential(s) to rank.`,
    }
  },

  add_reference: (i) => {
    const kind = str(i.kind, 'drug') as RefKind
    const name = str(i.name)
    const m = useMedical.getState()
    m.addRef(kind, name)
    const created = useMedical.getState().refs[0]
    m.updateRef(created.id, {
      category: str(i.category) || undefined,
      mechanism: str(i.mechanism) || undefined,
      indications: str(i.indications) || undefined,
      adverse: str(i.adverse) || undefined,
      notes: str(i.notes) || undefined,
    })
    return { label: `💊 ${name}`, result: `Added ${kind} "${name}" to the reference.` }
  },
}

export const runTool = (name: string, input: Record<string, unknown>): ToolOutcome => {
  const fn = EXECUTORS[name]
  if (!fn) return { label: `⚠️ unknown tool ${name}`, result: `No such tool: ${name}` }
  try {
    return fn(input)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { label: `⚠️ ${name} failed`, result: `Tool ${name} failed: ${msg}` }
  }
}
