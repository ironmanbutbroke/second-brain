import { useTodos } from '../store/todos'
import { usePlanning } from '../store/planning'
import { useStudy } from '../store/study'
import { useWork } from '../store/work'
import { useGym } from '../store/gym'
import { useDreams } from '../store/dreams'
import { useGallery } from '../store/gallery'
import { useUtility } from '../store/utility'
import { useStudio } from '../store/studio'
import { useMedical } from '../store/medical'
import { roomById, type RoomId } from '../rooms/registry'

export interface Hit {
  room: RoomId
  /** which tab inside the room holds it, so we can land in the right place */
  tab?: string
  title: string
  detail?: string
  icon: string
}

const has = (needle: string, ...hay: (string | undefined | number)[]) =>
  hay.some((h) => h !== undefined && String(h).toLowerCase().includes(needle))

/** One search across every room. Returns hits grouped in room order. */
export const searchHouse = (query: string, limitPerRoom = 6): Hit[] => {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []

  const out: Hit[] = []
  const push = (h: Hit) => out.push(h)

  for (const t of useTodos.getState().todos) {
    if (has(q, t.text))
      push({
        room: 'todo',
        tab: t.done || t.day >= new Date().toISOString().slice(0, 10) ? 'today' : 'left',
        title: t.text,
        detail: t.done ? 'done' : t.priority,
        icon: '✅',
      })
  }

  const planning = usePlanning.getState()
  for (const p of planning.plans)
    if (has(q, p.text))
      push({ room: 'planning', tab: 'plans', title: p.text, detail: p.scope, icon: '🗒️' })
  for (const h of planning.habits)
    if (has(q, h.name))
      push({ room: 'planning', tab: 'habits', title: h.name, detail: `${h.targetPerWeek}×/wk`, icon: h.emoji })

  const study = useStudy.getState()
  for (const s of study.sessions)
    if (has(q, s.subject, s.notes))
      push({ room: 'study', tab: 'desk', title: s.subject, detail: `${s.minutes} min`, icon: '⏱️' })
  for (const r of study.readings)
    if (has(q, r.title, r.author, r.takeaway))
      push({ room: 'study', tab: 'library', title: r.title, detail: r.author ?? r.kind, icon: '📖' })
  for (const h of study.rabbitHoles)
    if (has(q, h.topic, h.note))
      push({ room: 'study', tab: 'holes', title: h.topic, detail: h.priority, icon: '🕳️' })
  for (const c of study.courses)
    if (has(q, c.name, c.code, c.instructor))
      push({
        room: 'study',
        tab: 'courses',
        title: c.name,
        detail: `${c.lecturesDone}/${c.lectureTotal} lectures`,
        icon: '🎓',
      })
  for (const e of study.exams)
    if (has(q, e.title))
      push({
        room: 'study',
        tab: 'exams',
        title: e.title,
        detail: e.mark !== undefined && e.outOf ? `${e.mark}/${e.outOf}` : e.date,
        icon: '📝',
      })

  const medical = useMedical.getState()
  for (const c of medical.cases)
    if (has(q, c.complaint, c.oneLiner, c.diagnosis, c.lesson) || c.differentials.some((d) => has(q, d.name)))
      push({
        room: 'clinic',
        tab: 'cases',
        title: c.complaint,
        detail: c.diagnosis ?? `${c.differentials.length} differentials`,
        icon: '🧾',
      })
  for (const c of medical.cards)
    if (has(q, c.front, c.back, c.deck))
      push({ room: 'clinic', tab: 'cards', title: c.front, detail: c.deck, icon: '🃏' })
  for (const r of medical.refs)
    if (has(q, r.name, r.category, r.mechanism, r.indications, r.adverse, r.notes))
      push({ room: 'clinic', tab: 'refs', title: r.name, detail: r.category ?? r.kind, icon: '💊' })

  const work = useWork.getState()
  for (const p of work.projects)
    if (has(q, p.name, p.notes, p.nextAction))
      push({ room: 'work', tab: 'projects', title: p.name, detail: `${p.status} · ${p.progress}%`, icon: '🛠️' })
  for (const s of work.sessions)
    if (has(q, s.note))
      push({ room: 'work', tab: 'log', title: s.note || 'work session', detail: `${s.minutes} min`, icon: '⏱️' })

  const gym = useGym.getState()
  for (const e of gym.exercises)
    if (has(q, e.name, e.note))
      push({ room: 'gym', tab: 'exercises', title: e.name, detail: `${e.weight}kg · ${e.split}`, icon: '🏋️' })
  for (const m of gym.meals)
    if (has(q, m.items.join(' '), m.label))
      push({ room: 'gym', tab: 'meals', title: m.items.join(', '), detail: `${m.label} · ${m.day}`, icon: '🍽️' })
  for (const p of gym.programs)
    if (has(q, p.name))
      push({ room: 'gym', tab: 'course', title: p.name, detail: 'program', icon: '📋' })

  const dreams = useDreams.getState()
  for (const g of dreams.goals)
    if (has(q, g.title, g.why) || g.milestones.some((m) => has(q, m.text)))
      push({
        room: 'dreams',
        tab: g.achieved ? 'won' : 'chasing',
        title: g.title,
        detail: g.achieved ? 'achieved' : g.targetDate,
        icon: '🏆',
      })

  const utility = useUtility.getState()
  for (const r of utility.reminders)
    if (has(q, r.label))
      push({ room: 'utility', tab: 'reminders', title: r.label, detail: r.recurrence, icon: '🔔' })
  for (const m of utility.money)
    if (has(q, m.category, m.note))
      push({
        room: 'utility',
        tab: 'money',
        title: `${m.category} ${m.amount}`,
        detail: `${m.kind} · ${m.day}`,
        icon: m.kind === 'income' ? '💰' : '💸',
      })

  for (const p of useGallery.getState().photos)
    if (has(q, p.caption, p.tags.join(' ')))
      push({ room: 'gallery', tab: 'wall', title: p.caption || 'a photo', detail: p.tags.join(', '), icon: '🖼️' })

  const studio = useStudio.getState()
  for (const p of studio.portfolio)
    if (has(q, p.title, p.blurb, p.tech.join(' ')))
      push({ room: 'studio', tab: 'portfolio', title: p.title, detail: p.tech.join(', '), icon: '🎨' })
  for (const section of ['experience', 'education'] as const)
    for (const e of studio.cv[section])
      if (has(q, e.role, e.org, e.bullets.join(' ')))
        push({ room: 'studio', tab: 'cv', title: `${e.role} — ${e.org}`, detail: section, icon: '📄' })

  // cap per room so one noisy room can't drown the rest
  const seen = new Map<RoomId, number>()
  return out.filter((h) => {
    const n = (seen.get(h.room) ?? 0) + 1
    seen.set(h.room, n)
    return n <= limitPerRoom
  })
}

export const groupHits = (hits: Hit[]) => {
  const map = new Map<RoomId, Hit[]>()
  for (const h of hits) map.set(h.room, [...(map.get(h.room) ?? []), h])
  return [...map.entries()].map(([room, items]) => ({ room: roomById(room), items }))
}
