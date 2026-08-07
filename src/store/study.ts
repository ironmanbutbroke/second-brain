import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { logActivity } from './activity'

export interface StudySession {
  id: string
  subject: string
  minutes: number
  notes: string
  at: number
}

export type ReadingStatus = 'to-read' | 'reading' | 'done'
export type ReadingKind = 'article' | 'book' | 'paper' | 'video'

export interface Reading {
  id: string
  title: string
  url?: string
  kind: ReadingKind
  status: ReadingStatus
  takeaway?: string
  addedAt: number
  doneAt?: number
}

export interface RabbitHole {
  id: string
  topic: string
  note?: string
  addedAt: number
  explored: boolean
}

interface StudyState {
  sessions: StudySession[]
  readings: Reading[]
  rabbitHoles: RabbitHole[]
  /** live timer */
  activeSession: { subject: string; startedAt: number } | null
  startSession: (subject: string) => void
  stopSession: (notes?: string) => void
  cancelSession: () => void
  logSession: (subject: string, minutes: number, notes?: string) => void
  removeSession: (id: string) => void
  addReading: (title: string, kind: ReadingKind, url?: string) => void
  setReadingStatus: (id: string, status: ReadingStatus) => void
  setTakeaway: (id: string, takeaway: string) => void
  removeReading: (id: string) => void
  addRabbitHole: (topic: string, note?: string) => void
  toggleExplored: (id: string) => void
  removeRabbitHole: (id: string) => void
}

export const useStudy = create<StudyState>()(
  persist(
    (set, get) => ({
      sessions: [],
      readings: [],
      rabbitHoles: [],
      activeSession: null,
      startSession: (subject) => {
        set({ activeSession: { subject, startedAt: Date.now() } })
        logActivity('study', 'started studying', subject)
      },
      stopSession: (notes = '') => {
        const a = get().activeSession
        if (!a) return
        const minutes = Math.max(1, Math.round((Date.now() - a.startedAt) / 60000))
        set((s) => ({
          activeSession: null,
          sessions: [
            { id: uid(), subject: a.subject, minutes, notes, at: Date.now() },
            ...s.sessions,
          ],
        }))
        logActivity('study', `studied ${minutes} min`, a.subject)
      },
      cancelSession: () => set({ activeSession: null }),
      logSession: (subject, minutes, notes = '') => {
        set((s) => ({
          sessions: [{ id: uid(), subject, minutes, notes, at: Date.now() }, ...s.sessions],
        }))
        logActivity('study', `studied ${minutes} min`, subject)
      },
      removeSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),
      addReading: (title, kind, url) => {
        set((s) => ({
          readings: [
            { id: uid(), title, kind, url, status: 'to-read', addedAt: Date.now() },
            ...s.readings,
          ],
        }))
        logActivity('study', `added ${kind}`, title)
      },
      setReadingStatus: (id, status) => {
        const r = get().readings.find((x) => x.id === id)
        set((s) => ({
          readings: s.readings.map((x) =>
            x.id === id ? { ...x, status, doneAt: status === 'done' ? Date.now() : x.doneAt } : x,
          ),
        }))
        if (r && status === 'done') logActivity('study', 'finished reading', r.title)
      },
      setTakeaway: (id, takeaway) =>
        set((s) => ({ readings: s.readings.map((x) => (x.id === id ? { ...x, takeaway } : x)) })),
      removeReading: (id) => set((s) => ({ readings: s.readings.filter((x) => x.id !== id) })),
      addRabbitHole: (topic, note) => {
        set((s) => ({
          rabbitHoles: [
            { id: uid(), topic, note, addedAt: Date.now(), explored: false },
            ...s.rabbitHoles,
          ],
        }))
        logActivity('study', 'new rabbit hole', topic)
      },
      toggleExplored: (id) =>
        set((s) => ({
          rabbitHoles: s.rabbitHoles.map((x) => (x.id === id ? { ...x, explored: !x.explored } : x)),
        })),
      removeRabbitHole: (id) =>
        set((s) => ({ rabbitHoles: s.rabbitHoles.filter((x) => x.id !== id) })),
    }),
    { name: 'house:study', version: 1 },
  ),
)
