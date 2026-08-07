import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { logActivity } from './activity'

export type ProjectStatus = 'idea' | 'active' | 'paused' | 'done'

export interface Project {
  id: string
  name: string
  status: ProjectStatus
  progress: number // 0..100
  notes: string
  nextAction: string
  createdAt: number
  updatedAt: number
}

export interface WorkSession {
  id: string
  projectId?: string
  minutes: number
  note: string
  at: number
}

interface WorkState {
  projects: Project[]
  sessions: WorkSession[]
  addProject: (name: string) => void
  updateProject: (id: string, patch: Partial<Omit<Project, 'id' | 'createdAt'>>) => void
  removeProject: (id: string) => void
  logWork: (minutes: number, note: string, projectId?: string) => void
  removeWorkSession: (id: string) => void
}

export const useWork = create<WorkState>()(
  persist(
    (set, get) => ({
      projects: [],
      sessions: [],
      addProject: (name) => {
        set((s) => ({
          projects: [
            {
              id: uid(),
              name,
              status: 'idea',
              progress: 0,
              notes: '',
              nextAction: '',
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
            ...s.projects,
          ],
        }))
        logActivity('work', 'new project', name)
      },
      updateProject: (id, patch) => {
        const before = get().projects.find((p) => p.id === id)
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p,
          ),
        }))
        if (!before) return
        if (patch.status && patch.status !== before.status)
          logActivity('work', `project ${patch.status}`, before.name)
        else if (patch.progress !== undefined && patch.progress !== before.progress)
          logActivity('work', `progress ${patch.progress}%`, before.name)
      },
      removeProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          sessions: s.sessions.filter((w) => w.projectId !== id),
        })),
      logWork: (minutes, note, projectId) => {
        set((s) => ({
          sessions: [{ id: uid(), projectId, minutes, note, at: Date.now() }, ...s.sessions],
        }))
        const proj = projectId ? get().projects.find((p) => p.id === projectId) : undefined
        logActivity('work', `worked ${minutes} min`, proj ? proj.name : note || 'work session')
      },
      removeWorkSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),
    }),
    { name: 'house:work', version: 1 },
  ),
)
