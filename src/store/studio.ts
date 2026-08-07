import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { logActivity } from './activity'

export interface CVEntry {
  id: string
  role: string
  org: string
  from: string
  to: string
  bullets: string[]
}

export interface PortfolioPiece {
  id: string
  title: string
  blurb: string
  url?: string
  tech: string[]
}

export interface CV {
  name: string
  headline: string
  summary: string
  email: string
  location: string
  links: { id: string; label: string; url: string }[]
  experience: CVEntry[]
  education: CVEntry[]
  skills: string[]
}

interface StudioState {
  cv: CV
  portfolio: PortfolioPiece[]
  setCVField: <K extends keyof CV>(key: K, value: CV[K]) => void
  addLink: (label: string, url: string) => void
  removeLink: (id: string) => void
  addEntry: (section: 'experience' | 'education') => void
  updateEntry: (section: 'experience' | 'education', id: string, patch: Partial<CVEntry>) => void
  removeEntry: (section: 'experience' | 'education', id: string) => void
  addPiece: (title: string) => void
  updatePiece: (id: string, patch: Partial<PortfolioPiece>) => void
  removePiece: (id: string) => void
}

const emptyCV: CV = {
  name: '',
  headline: '',
  summary: '',
  email: '',
  location: '',
  links: [],
  experience: [],
  education: [],
  skills: [],
}

export const useStudio = create<StudioState>()(
  persist(
    (set) => ({
      cv: emptyCV,
      portfolio: [],
      setCVField: (key, value) => set((s) => ({ cv: { ...s.cv, [key]: value } })),
      addLink: (label, url) =>
        set((s) => ({ cv: { ...s.cv, links: [...s.cv.links, { id: uid(), label, url }] } })),
      removeLink: (id) =>
        set((s) => ({ cv: { ...s.cv, links: s.cv.links.filter((l) => l.id !== id) } })),
      addEntry: (section) =>
        set((s) => ({
          cv: {
            ...s.cv,
            [section]: [
              ...s.cv[section],
              { id: uid(), role: '', org: '', from: '', to: '', bullets: [] } as CVEntry,
            ],
          },
        })),
      updateEntry: (section, id, patch) =>
        set((s) => ({
          cv: {
            ...s.cv,
            [section]: s.cv[section].map((e) => (e.id === id ? { ...e, ...patch } : e)),
          },
        })),
      removeEntry: (section, id) =>
        set((s) => ({
          cv: { ...s.cv, [section]: s.cv[section].filter((e) => e.id !== id) },
        })),
      addPiece: (title) => {
        set((s) => ({
          portfolio: [{ id: uid(), title, blurb: '', tech: [] }, ...s.portfolio],
        }))
        logActivity('studio', 'added portfolio piece', title)
      },
      updatePiece: (id, patch) =>
        set((s) => ({ portfolio: s.portfolio.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      removePiece: (id) => set((s) => ({ portfolio: s.portfolio.filter((p) => p.id !== id) })),
    }),
    { name: 'house:studio', version: 1 },
  ),
)
