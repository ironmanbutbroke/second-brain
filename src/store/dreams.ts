import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { logActivity } from './activity'

export interface Milestone {
  id: string
  text: string
  done: boolean
}

export interface Goal {
  id: string
  title: string
  why: string
  targetDate?: string // dayKey
  milestones: Milestone[]
  achieved: boolean
  achievedAt?: number
  createdAt: number
}

interface DreamState {
  goals: Goal[]
  addGoal: (title: string, why?: string, targetDate?: string) => void
  updateGoal: (id: string, patch: Partial<Omit<Goal, 'id' | 'createdAt'>>) => void
  addMilestone: (goalId: string, text: string) => void
  toggleMilestone: (goalId: string, milestoneId: string) => void
  removeMilestone: (goalId: string, milestoneId: string) => void
  achieveGoal: (id: string) => void
  removeGoal: (id: string) => void
}

export const useDreams = create<DreamState>()(
  persist(
    (set, get) => ({
      goals: [],
      addGoal: (title, why = '', targetDate) => {
        set((s) => ({
          goals: [
            {
              id: uid(),
              title,
              why,
              targetDate,
              milestones: [],
              achieved: false,
              createdAt: Date.now(),
            },
            ...s.goals,
          ],
        }))
        logActivity('dreams', 'new goal', title)
      },
      updateGoal: (id, patch) =>
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),
      addMilestone: (goalId, text) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === goalId
              ? { ...g, milestones: [...g.milestones, { id: uid(), text, done: false }] }
              : g,
          ),
        })),
      toggleMilestone: (goalId, milestoneId) => {
        const g = get().goals.find((x) => x.id === goalId)
        const m = g?.milestones.find((x) => x.id === milestoneId)
        set((s) => ({
          goals: s.goals.map((x) =>
            x.id === goalId
              ? {
                  ...x,
                  milestones: x.milestones.map((mm) =>
                    mm.id === milestoneId ? { ...mm, done: !mm.done } : mm,
                  ),
                }
              : x,
          ),
        }))
        if (g && m && !m.done) logActivity('dreams', 'milestone hit', `${g.title} — ${m.text}`)
      },
      removeMilestone: (goalId, milestoneId) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === goalId
              ? { ...g, milestones: g.milestones.filter((m) => m.id !== milestoneId) }
              : g,
          ),
        })),
      achieveGoal: (id) => {
        const g = get().goals.find((x) => x.id === id)
        set((s) => ({
          goals: s.goals.map((x) =>
            x.id === id
              ? { ...x, achieved: !x.achieved, achievedAt: !x.achieved ? Date.now() : undefined }
              : x,
          ),
        }))
        if (g && !g.achieved) logActivity('dreams', '🏆 ACHIEVED', g.title)
      },
      removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
    }),
    { name: 'house:dreams', version: 1 },
  ),
)

export const goalProgress = (g: Goal): number => {
  if (g.achieved) return 100
  if (g.milestones.length === 0) return 0
  return Math.round((g.milestones.filter((m) => m.done).length / g.milestones.length) * 100)
}
