import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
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

interface GymState {
  programs: Program[]
  lifts: LiftEntry[]
  addProgram: (name: string, sessionCount: number, note?: string) => void
  toggleProgramSession: (programId: string, sessionId: string) => void
  removeProgram: (id: string) => void
  logLift: (exercise: string, weight: number, sets: number, reps: number) => void
  removeLift: (id: string) => void
}

export const useGym = create<GymState>()(
  persist(
    (set, get) => ({
      programs: [],
      lifts: [],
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
        if (prog && sess && !sess.done)
          logActivity('gym', `${sess.label} done`, prog.name)
      },
      removeProgram: (id) => set((s) => ({ programs: s.programs.filter((p) => p.id !== id) })),
      logLift: (exercise, weight, sets, reps) => {
        set((s) => ({
          lifts: [{ id: uid(), exercise, weight, sets, reps, at: Date.now() }, ...s.lifts],
        }))
        logActivity('gym', `lifted ${weight}kg ×${sets}×${reps}`, exercise)
      },
      removeLift: (id) => set((s) => ({ lifts: s.lifts.filter((x) => x.id !== id) })),
    }),
    { name: 'house:gym', version: 1 },
  ),
)
