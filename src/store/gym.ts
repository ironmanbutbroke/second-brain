import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { todayKey } from '../lib/dates'
import { logActivity } from './activity'

export interface ProgramSession {
  id: string
  label: string
  done: boolean
  doneAt?: number
}

export interface Program {
  id: string
  name: string
  note: string
  sessions: ProgramSession[]
  createdAt: number
}

export interface LiftEntry {
  id: string
  exercise: string
  weight: number // kg
  sets: number
  reps: number
  at: number
}

export type SplitId = 'A' | 'B' | 'C'

export interface Split {
  id: SplitId
  name: string
}

export interface Exercise {
  id: string
  name: string
  split: SplitId
  photoId?: string
  sets: number
  reps: number
  weight: number
  note?: string
  order: number
  createdAt: number
}

export type MealLabel = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack'

export interface Meal {
  id: string
  day: string // dayKey
  time: string // HH:MM
  label: MealLabel
  items: string[]
  note?: string
  createdAt: number
}

export const DEFAULT_SPLITS: Split[] = [
  { id: 'A', name: 'Chest · Triceps · Shoulders' },
  { id: 'B', name: 'Legs · Abs' },
  { id: 'C', name: 'Back · Biceps' },
]

interface GymState {
  programs: Program[]
  lifts: LiftEntry[]
  splits: Split[]
  exercises: Exercise[]
  meals: Meal[]

  addProgram: (name: string, sessionCount: number, note?: string) => void
  toggleProgramSession: (programId: string, sessionId: string) => void
  removeProgram: (id: string) => void

  logLift: (exercise: string, weight: number, sets: number, reps: number) => void
  removeLift: (id: string) => void

  renameSplit: (id: SplitId, name: string) => void

  addExercise: (name: string, split: SplitId) => void
  updateExercise: (id: string, patch: Partial<Omit<Exercise, 'id' | 'createdAt'>>) => void
  /** Change the working weight and record it in the lift history. */
  setExerciseWeight: (id: string, weight: number) => void
  moveExercise: (id: string, dir: -1 | 1) => void
  removeExercise: (id: string) => void

  addMeal: (label: MealLabel, time: string, items: string[], day?: string) => void
  updateMeal: (id: string, patch: Partial<Omit<Meal, 'id' | 'createdAt'>>) => void
  removeMeal: (id: string) => void
}

export const useGym = create<GymState>()(
  persist(
    (set, get) => ({
      programs: [],
      lifts: [],
      splits: DEFAULT_SPLITS,
      exercises: [],
      meals: [],

      addProgram: (name, sessionCount, note = '') => {
        const sessions: ProgramSession[] = Array.from({ length: sessionCount }, (_, i) => ({
          id: uid(),
          label: `Session ${i + 1}`,
          done: false,
        }))
        set((s) => ({
          programs: [{ id: uid(), name, note, sessions, createdAt: Date.now() }, ...s.programs],
        }))
        logActivity('gym', 'new program', name)
      },

      toggleProgramSession: (programId, sessionId) => {
        const prog = get().programs.find((p) => p.id === programId)
        const sess = prog?.sessions.find((x) => x.id === sessionId)
        set((s) => ({
          programs: s.programs.map((p) =>
            p.id === programId
              ? {
                  ...p,
                  sessions: p.sessions.map((x) =>
                    x.id === sessionId
                      ? { ...x, done: !x.done, doneAt: !x.done ? Date.now() : undefined }
                      : x,
                  ),
                }
              : p,
          ),
        }))
        if (prog && sess && !sess.done) logActivity('gym', `${sess.label} done`, prog.name)
      },

      removeProgram: (id) => set((s) => ({ programs: s.programs.filter((p) => p.id !== id) })),

      logLift: (exercise, weight, sets, reps) => {
        set((s) => ({
          lifts: [{ id: uid(), exercise, weight, sets, reps, at: Date.now() }, ...s.lifts],
        }))
        logActivity('gym', `lifted ${weight}kg ×${sets}×${reps}`, exercise)
      },

      removeLift: (id) => set((s) => ({ lifts: s.lifts.filter((x) => x.id !== id) })),

      renameSplit: (id, name) =>
        set((s) => ({ splits: s.splits.map((x) => (x.id === id ? { ...x, name } : x)) })),

      addExercise: (name, split) => {
        const order = Math.max(0, ...get().exercises.filter((e) => e.split === split).map((e) => e.order)) + 1
        set((s) => ({
          exercises: [
            ...s.exercises,
            { id: uid(), name, split, sets: 3, reps: 8, weight: 0, order, createdAt: Date.now() },
          ],
        }))
        logActivity('gym', `added to ${split}`, name)
      },

      updateExercise: (id, patch) =>
        set((s) => ({ exercises: s.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),

      setExerciseWeight: (id, weight) => {
        const ex = get().exercises.find((e) => e.id === id)
        if (!ex) return
        const next = Math.max(0, weight)
        set((s) => ({ exercises: s.exercises.map((e) => (e.id === id ? { ...e, weight: next } : e)) }))
        // The table is the main way to log, so a weight change is a real lift entry.
        if (next > 0 && next !== ex.weight) get().logLift(ex.name, next, ex.sets, ex.reps)
      },

      moveExercise: (id, dir) => {
        const list = get()
          .exercises.filter((e) => e.split === get().exercises.find((x) => x.id === id)?.split)
          .sort((a, b) => a.order - b.order)
        const i = list.findIndex((e) => e.id === id)
        const j = i + dir
        if (i < 0 || j < 0 || j >= list.length) return
        const a = list[i]
        const b = list[j]
        set((s) => ({
          exercises: s.exercises.map((e) =>
            e.id === a.id ? { ...e, order: b.order } : e.id === b.id ? { ...e, order: a.order } : e,
          ),
        }))
      },

      removeExercise: (id) => set((s) => ({ exercises: s.exercises.filter((e) => e.id !== id) })),

      addMeal: (label, time, items, day = todayKey()) => {
        set((s) => ({
          meals: [{ id: uid(), day, time, label, items, createdAt: Date.now() }, ...s.meals],
        }))
        logActivity('gym', `ate (${label.toLowerCase()})`, items.join(', ') || label)
      },

      updateMeal: (id, patch) =>
        set((s) => ({ meals: s.meals.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),

      removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id) })),
    }),
    {
      name: 'house:gym',
      version: 2,
      migrate: (persisted) => {
        const s = (persisted ?? {}) as Partial<GymState>
        return {
          ...s,
          splits: s.splits?.length ? s.splits : DEFAULT_SPLITS,
          exercises: s.exercises ?? [],
          meals: s.meals ?? [],
        } as GymState
      },
    },
  ),
)

export const exercisesInSplit = (all: Exercise[], split: SplitId): Exercise[] =>
  all.filter((e) => e.split === split).sort((a, b) => a.order - b.order)
