import { useActivity } from '../store/activity'
import { useTodos } from '../store/todos'
import { habitAgeDays, habitRate, habitStreak, usePlanning } from '../store/planning'
import { useStudy } from '../store/study'
import { useWork } from '../store/work'
import { useGym } from '../store/gym'
import { useDreams, goalProgress } from '../store/dreams'
import { useGallery } from '../store/gallery'
import { isReminderDue, monthTotals, monthlySubscriptionCost, useUtility } from '../store/utility'
import { useSettings } from '../store/settings'
import { useRitual, recentReflections } from '../store/ritual'
import { dueCards, useMedical } from '../store/medical'
import { dayKey, daysBetween, lastNDayKeys, monthKey, todayKey, weekKey } from '../lib/dates'
import { fmtMoney } from '../lib/money'
import { HALL_DOORS, type RoomId } from '../rooms/registry'

export interface Insight {
  tone: 'good' | 'warn' | 'idle'
  room?: RoomId
  text: string
}

export interface HouseDigest {
  today: string
  todos: { today: number; done: number; overdue: number; open: string[] }
  habits: { name: string; streak: number; rate14d: number; targetPerWeek: number; doneToday: boolean; ageDays: number }[]
  plans: { day: string[]; week: string[]; month: string[] }
  study: {
    minutesThisWeek: number
    minutesLastWeek: number
    recentSubjects: string[]
    reading: { toRead: number; reading: number; done: number }
    rabbitHoles: { topic: string; priority: string }[]
    courses: { name: string; lecturesDone: number; lectureTotal: number }[]
    exams: { title: string; course?: string; date?: string; mark?: string }[]
  }
  work: { projects: { name: string; status: string; progress: number; nextAction: string }[]; minutesThisWeek: number }
  gym: {
    programs: { name: string; done: number; total: number }[]
    recentLifts: string[]
    lastWorkoutDaysAgo: number | null
    splits: { id: string; name: string; exercises: string[] }[]
    recentMeals: string[]
  }
  dreams: { open: { title: string; progress: number; daysLeft: number | null }[]; achieved: number }
  money: { currency: string; income: number; expense: number; net: number; subscriptions: number; topCategories: [string, number][] }
  reminders: { dueToday: string[]; total: number }
  gallery: { photos: number; pinned: number; tags: string[] }
  medical: {
    openCases: { complaint: string; differentials: number; ruledOut: number }[]
    closedCases: number
    cardsDue: number
    cardsTotal: number
    mastered: number
    weakCards: string[]
    decks: string[]
    refs: number
  }
  ritual: {
    morningDone: boolean
    eveningDone: boolean
    focus: { text: string; done: boolean }[]
    tomorrowFirst: string
    recentReflections: { day: string; text: string }[]
  }
  neglectedRooms: { room: string; daysAgo: number | null }[]
  recentActivity: string[]
  previousAnswers: { question: string; answer: string }[]
}

/** Snapshot of the whole house — feeds both the Mirror and the AI concierge. */
export const buildDigest = (): HouseDigest => {
  const today = todayKey()
  const { todos } = useTodos.getState()
  const { habits, plans } = usePlanning.getState()
  const study = useStudy.getState()
  const work = useWork.getState()
  const gym = useGym.getState()
  const dreams = useDreams.getState()
  const gallery = useGallery.getState()
  const utility = useUtility.getState()
  const activity = useActivity.getState()
  const settings = useSettings.getState()
  const medical = useMedical.getState()
  const ritualState = useRitual.getState()
  const todayRitual = ritualState.days[today]

  const week1 = new Set(lastNDayKeys(7))
  const week2 = new Set(lastNDayKeys(14).slice(0, 7))

  const todayTodos = todos.filter((t) => t.day === today)
  const activeHabits = habits.filter((h) => !h.archived)

  const lifts = gym.lifts
  const lastGymAt = Math.max(
    lifts[0]?.at ?? 0,
    ...gym.programs.flatMap((p) => p.sessions.filter((s) => s.doneAt).map((s) => s.doneAt!)),
  )

  const last = activity.lastByRoom()
  const neglected = HALL_DOORS.map((r) => {
    const ev = last[r.id]
    return {
      room: r.name,
      daysAgo: ev ? daysBetween(dayKey(new Date(ev.at)), today) : null,
    }
  })
    .filter((r) => r.daysAgo === null || r.daysAgo >= 5)
    .sort((a, b) => (b.daysAgo ?? 999) - (a.daysAgo ?? 999))

  const mt = monthTotals(utility.money)
  const catMap = new Map<string, number>()
  for (const e of utility.money) {
    if (e.kind === 'expense' && e.day.startsWith(monthKey()))
      catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amount)
  }

  return {
    today,
    todos: {
      today: todayTodos.length,
      done: todayTodos.filter((t) => t.done).length,
      overdue: todos.filter((t) => !t.done && t.day < today).length,
      open: todayTodos.filter((t) => !t.done).map((t) => t.text).slice(0, 10),
    },
    habits: activeHabits.map((h) => ({
      name: h.name,
      streak: habitStreak(h),
      rate14d: Math.round(habitRate(h) * 100),
      targetPerWeek: h.targetPerWeek,
      doneToday: !!h.checks[today],
      ageDays: habitAgeDays(h),
    })),
    plans: {
      day: plans.filter((p) => p.scope === 'day' && p.period === today && !p.done).map((p) => p.text),
      week: plans.filter((p) => p.scope === 'week' && p.period === weekKey() && !p.done).map((p) => p.text),
      month: plans.filter((p) => p.scope === 'month' && p.period === monthKey() && !p.done).map((p) => p.text),
    },
    study: {
      minutesThisWeek: study.sessions.filter((s) => week1.has(dayKey(new Date(s.at)))).reduce((a, s) => a + s.minutes, 0),
      minutesLastWeek: study.sessions.filter((s) => week2.has(dayKey(new Date(s.at)))).reduce((a, s) => a + s.minutes, 0),
      recentSubjects: [...new Set(study.sessions.slice(0, 12).map((s) => s.subject))],
      reading: {
        toRead: study.readings.filter((r) => r.status === 'to-read').length,
        reading: study.readings.filter((r) => r.status === 'reading').length,
        done: study.readings.filter((r) => r.status === 'done').length,
      },
      rabbitHoles: study.rabbitHoles
        .filter((r) => !r.explored)
        .map((r) => ({ topic: r.topic, priority: r.priority }))
        .slice(0, 12),
      courses: study.courses.map((c) => ({
        name: c.name,
        lecturesDone: c.lecturesDone,
        lectureTotal: c.lectureTotal,
      })),
      exams: study.exams.slice(0, 12).map((e) => ({
        title: e.title,
        course: study.courses.find((c) => c.id === e.courseId)?.name,
        date: e.date,
        mark: e.mark !== undefined && e.outOf ? `${e.mark}/${e.outOf}` : undefined,
      })),
    },
    work: {
      projects: work.projects.map((p) => ({
        name: p.name,
        status: p.status,
        progress: p.progress,
        nextAction: p.nextAction,
      })),
      minutesThisWeek: work.sessions.filter((s) => week1.has(dayKey(new Date(s.at)))).reduce((a, s) => a + s.minutes, 0),
    },
    gym: {
      programs: gym.programs.map((p) => ({
        name: p.name,
        done: p.sessions.filter((s) => s.done).length,
        total: p.sessions.length,
      })),
      recentLifts: lifts.slice(0, 8).map((l) => `${l.exercise} ${l.weight}kg ×${l.sets}×${l.reps}`),
      lastWorkoutDaysAgo: lastGymAt > 0 ? daysBetween(dayKey(new Date(lastGymAt)), today) : null,
      splits: gym.splits.map((sp) => ({
        id: sp.id,
        name: sp.name,
        exercises: gym.exercises
          .filter((e) => e.split === sp.id)
          .sort((a, b) => a.order - b.order)
          .map((e) => `${e.name} ${e.weight}kg ×${e.sets}×${e.reps}`),
      })),
      recentMeals: gym.meals
        .slice(0, 10)
        .map((m) => `${m.day} ${m.time} ${m.label}: ${m.items.join(', ')}`),
    },
    dreams: {
      open: dreams.goals
        .filter((g) => !g.achieved)
        .map((g) => ({
          title: g.title,
          progress: goalProgress(g),
          daysLeft: g.targetDate ? daysBetween(today, g.targetDate) : null,
        })),
      achieved: dreams.goals.filter((g) => g.achieved).length,
    },
    money: {
      currency: utility.currency,
      income: mt.income,
      expense: mt.expense,
      net: mt.net,
      subscriptions: monthlySubscriptionCost(utility.reminders),
      topCategories: [...catMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    },
    reminders: {
      dueToday: utility.reminders.filter((r) => isReminderDue(r, today)).map((r) => r.label),
      total: utility.reminders.length,
    },
    gallery: {
      photos: gallery.photos.length,
      pinned: gallery.photos.filter((p) => p.pinned).length,
      tags: [...new Set(gallery.photos.flatMap((p) => p.tags))].slice(0, 12),
    },
    medical: {
      openCases: medical.cases
        .filter((c) => !c.closed)
        .slice(0, 8)
        .map((c) => ({
          complaint: c.complaint,
          differentials: c.differentials.length,
          ruledOut: c.differentials.filter((d) => d.verdict === false).length,
        })),
      closedCases: medical.cases.filter((c) => c.closed).length,
      cardsDue: dueCards(medical.cards, today).length,
      cardsTotal: medical.cards.length,
      mastered: medical.cards.filter((c) => c.box >= 5).length,
      // the cards you keep forgetting — the ones actually worth talking about
      weakCards: medical.cards
        .filter((c) => c.lapses >= 2)
        .sort((a, b) => b.lapses - a.lapses)
        .slice(0, 6)
        .map((c) => `${c.deck}: ${c.front}`),
      decks: [...new Set(medical.cards.map((c) => c.deck))],
      refs: medical.refs.length,
    },
    ritual: {
      morningDone: !!todayRitual?.morningDoneAt,
      eveningDone: !!todayRitual?.eveningDoneAt,
      focus: (todayRitual?.focus ?? []).map((f) => ({
        text: f,
        done: !!todayRitual?.doneFocus.includes(f),
      })),
      tomorrowFirst: todayRitual?.tomorrowFirst ?? '',
      recentReflections: recentReflections(ritualState.days, 7).map((r) => ({
        day: r.day,
        text: r.reflection,
      })),
    },
    neglectedRooms: neglected,
    recentActivity: activity.log.slice(0, 25).map((e) => `${e.action}: ${e.label}`),
    previousAnswers: settings.reviewAnswers.slice(0, 6).map((a) => ({ question: a.question, answer: a.answer })),
  }
}

/** Local, no-API analytics for the Mirror. */
export const localInsights = (d: HouseDigest): Insight[] => {
  const out: Insight[] = []

  // A habit needs a few days on the board before its rate means anything.
  const judged = d.habits.filter((h) => h.ageDays >= 4)
  const strong = judged.filter((h) => h.rate14d >= 80)
  const weak = judged.filter((h) => h.rate14d < 50)
  if (strong.length) {
    const best = strong.sort((a, b) => b.streak - a.streak)[0]
    out.push({
      tone: 'good',
      room: 'planning',
      text: `${best.name} is holding — ${best.streak} day streak, ${best.rate14d}% of target over two weeks.`,
    })
  }
  if (weak.length) {
    out.push({
      tone: 'warn',
      room: 'planning',
      text: `${weak.map((h) => h.name).join(', ')} ${weak.length === 1 ? 'is' : 'are'} slipping — under half of target. Shrink the habit or drop it.`,
    })
  }

  if (d.study.minutesThisWeek > 0 || d.study.minutesLastWeek > 0) {
    const delta = d.study.minutesThisWeek - d.study.minutesLastWeek
    out.push({
      tone: delta >= 0 ? 'good' : 'warn',
      room: 'study',
      text:
        delta >= 0
          ? `Studied ${d.study.minutesThisWeek} min this week, ${delta === 0 ? 'same as' : `${delta} more than`} last week.`
          : `Study is down ${Math.abs(delta)} min vs last week (${d.study.minutesThisWeek} min).`,
    })
  }

  if (d.gym.lastWorkoutDaysAgo !== null && d.gym.lastWorkoutDaysAgo >= 4) {
    out.push({
      tone: 'warn',
      room: 'gym',
      text: `Last workout was ${d.gym.lastWorkoutDaysAgo} days ago. The Gym Room is getting dusty.`,
    })
  }

  if (d.todos.overdue >= 3) {
    out.push({
      tone: 'warn',
      room: 'todo',
      text: `${d.todos.overdue} tasks left behind from earlier days. Carry the real ones over, delete the rest.`,
    })
  }

  const stalled = d.work.projects.filter((p) => p.status === 'active' && !p.nextAction)
  if (stalled.length) {
    out.push({
      tone: 'warn',
      room: 'work',
      text: `${stalled.map((p) => p.name).join(', ')} ${stalled.length === 1 ? 'has' : 'have'} no next action — that's how projects stall.`,
    })
  }

  if (d.money.expense > 0) {
    const subShare = d.money.expense ? Math.round((d.money.subscriptions / d.money.expense) * 100) : 0
    if (d.money.subscriptions > 0 && subShare >= 25) {
      out.push({
        tone: 'warn',
        room: 'utility',
        text: `Subscriptions are ${fmtMoney(d.money.subscriptions, d.money.currency)}/mo — about ${subShare}% of what you spent this month. Worth a cull?`,
      })
    }
    out.push({
      tone: d.money.net >= 0 ? 'good' : 'warn',
      room: 'utility',
      text:
        d.money.net >= 0
          ? `You're up ${fmtMoney(d.money.net, d.money.currency)} this month.`
          : `You're down ${fmtMoney(Math.abs(d.money.net), d.money.currency)} this month.`,
    })
  }

  const soon = d.dreams.open.filter((g) => g.daysLeft !== null && g.daysLeft <= 30 && g.daysLeft >= 0)
  if (soon.length) {
    const g = soon.sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))[0]
    out.push({
      tone: g.progress >= 60 ? 'good' : 'warn',
      room: 'dreams',
      text: `"${g.title}" is ${g.daysLeft} days out at ${g.progress}%. ${g.progress >= 60 ? 'On pace.' : 'Needs attention this week.'}`,
    })
  }

  const behind = d.study.courses.filter((c) => c.lectureTotal > 0 && c.lecturesDone / c.lectureTotal < 0.4)
  if (behind.length && d.study.courses.length)
    out.push({
      tone: 'warn',
      room: 'study',
      text: `${behind.map((c) => c.name).join(', ')} ${behind.length === 1 ? 'is' : 'are'} under 40% of lectures done.`,
    })

  const gradedExams = d.study.exams.filter((e) => e.mark)
  if (gradedExams.length)
    out.push({
      tone: 'good',
      room: 'study',
      text: `${gradedExams.length} exam${gradedExams.length === 1 ? '' : 's'} marked so far — latest: ${gradedExams[0].title} ${gradedExams[0].mark}.`,
    })

  if (d.medical.cardsDue > 0)
    out.push({
      tone: d.medical.cardsDue > 30 ? 'warn' : 'good',
      room: 'clinic',
      text:
        d.medical.cardsDue > 30
          ? `${d.medical.cardsDue} flashcards are due — the pile grows fast. Do 20 now, the rest tomorrow.`
          : `${d.medical.cardsDue} flashcard${d.medical.cardsDue === 1 ? '' : 's'} due today. Ten minutes clears it.`,
    })
  if (d.medical.weakCards.length >= 3)
    out.push({
      tone: 'warn',
      room: 'clinic',
      text: `These keep slipping: ${d.medical.weakCards.slice(0, 3).join('; ')}. Rewrite them shorter — a card you miss twice is usually a card asking two questions.`,
    })
  if (d.medical.openCases.length) {
    const stale = d.medical.openCases.filter((c) => c.differentials < 3)
    if (stale.length)
      out.push({
        tone: 'idle',
        room: 'clinic',
        text: `${stale.length} open case${stale.length === 1 ? ' has' : 's have'} under three differentials. The value is in forcing a wider list before you narrow.`,
      })
  }

  if (d.ritual.focus.length) {
    const done = d.ritual.focus.filter((f) => f.done).length
    out.push({
      tone: done === d.ritual.focus.length ? 'good' : 'idle',
      room: 'planning',
      text:
        done === d.ritual.focus.length
          ? `All ${done} of today's focus items are done. That's a full day.`
          : `${done}/${d.ritual.focus.length} of today's focus done — next up: ${d.ritual.focus.find((f) => !f.done)?.text}.`,
    })
  }

  for (const n of d.neglectedRooms.slice(0, 2)) {
    // Room names like "The Workshop" already carry their article.
    const name = /^the /i.test(n.room) ? n.room : `the ${n.room}`
    out.push({
      tone: 'idle',
      text:
        n.daysAgo === null
          ? `You've never used ${name}. Worth a visit, or is it not for you?`
          : `Nothing logged in ${name} for ${n.daysAgo} days.`,
    })
  }

  if (out.length === 0)
    out.push({
      tone: 'idle',
      text: 'Not enough logged yet for the mirror to say anything useful. Use the house for a few days and come back.',
    })

  return out
}

/** Review questions generated locally — no API needed. */
export const reviewQuestions = (d: HouseDigest): string[] => {
  const qs: string[] = []
  const weak = d.habits.filter((h) => h.ageDays >= 7 && h.rate14d < 50)
  for (const h of weak.slice(0, 2))
    qs.push(`You've been at "${h.name}" for a while and it's at ${h.rate14d}% of target. Keep it, shrink it, or drop it?`)

  const stalled = d.work.projects.filter((p) => p.status === 'active' && p.progress < 20)
  for (const p of stalled.slice(0, 1))
    qs.push(`"${p.name}" has been active but barely moved. Is it still worth your time this month?`)

  const bigHoles = d.study.rabbitHoles.filter((h) => h.priority === 'high')
  if (bigHoles.length >= 2)
    qs.push(`You've marked ${bigHoles.length} rabbit holes as big: ${bigHoles.slice(0, 3).map((h) => h.topic).join(', ')}. Which ONE gets your time next?`)
  else if (d.study.rabbitHoles.length >= 4)
    qs.push(`You have ${d.study.rabbitHoles.length} rabbit holes parked. Which ONE do you actually want to go deep on next?`)

  if (d.dreams.open.length >= 4)
    qs.push(`You're chasing ${d.dreams.open.length} goals at once. If you could only finish one this month, which?`)

  if (d.money.subscriptions > 0)
    qs.push(`Which subscription have you not genuinely used in the last month?`)

  if (qs.length === 0)
    qs.push('What is one thing you did this week that you want more of next week?')

  return qs.slice(0, 4)
}
