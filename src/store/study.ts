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
  author?: string
  pages?: number
  coverPhotoId?: string
  addedAt: number
  doneAt?: number
}

/** How big a rabbit hole is — drives the hexagon's colour and size. */
export type HolePriority = 'high' | 'med' | 'low'

export interface RabbitHole {
  id: string
  topic: string
  note?: string
  priority: HolePriority
  addedAt: number
  explored: boolean
}

export interface Course {
  id: string
  name: string
  code?: string
  instructor?: string
  coverPhotoId?: string
  lectureTotal: number
  lecturesDone: number
  note?: string
  createdAt: number
}

export interface Exam {
  id: string
  courseId?: string
  title: string
  date?: string // dayKey
  mark?: number
  outOf?: number
  lecturesCovered?: number
  note?: string
  createdAt: number
}

interface StudyState {
  sessions: StudySession[]
  readings: Reading[]
  rabbitHoles: RabbitHole[]
  courses: Course[]
  exams: Exam[]
  activeSession: { subject: string; startedAt: number } | null

  startSession: (subject: string) => void
  stopSession: (notes?: string) => void
  cancelSession: () => void
  logSession: (subject: string, minutes: number, notes?: string) => void
  removeSession: (id: string) => void

  addReading: (title: string, kind: ReadingKind, url?: string) => void
  updateReading: (id: string, patch: Partial<Omit<Reading, 'id' | 'addedAt'>>) => void
  setReadingStatus: (id: string, status: ReadingStatus) => void
  setTakeaway: (id: string, takeaway: string) => void
  removeReading: (id: string) => void

  addRabbitHole: (topic: string, priority?: HolePriority, note?: string) => void
  updateRabbitHole: (id: string, patch: Partial<Omit<RabbitHole, 'id' | 'addedAt'>>) => void
  toggleExplored: (id: string) => void
  removeRabbitHole: (id: string) => void

  addCourse: (name: string, lectureTotal?: number) => void
  updateCourse: (id: string, patch: Partial<Omit<Course, 'id' | 'createdAt'>>) => void
  bumpLectures: (id: string, delta: number) => void
  removeCourse: (id: string) => void

  addExam: (title: string, courseId?: string) => void
  updateExam: (id: string, patch: Partial<Omit<Exam, 'id' | 'createdAt'>>) => void
  removeExam: (id: string) => void
}

export const useStudy = create<StudyState>()(
  persist(
    (set, get) => ({
      sessions: [],
      readings: [],
      rabbitHoles: [],
      courses: [],
      exams: [],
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
          sessions: [{ id: uid(), subject: a.subject, minutes, notes, at: Date.now() }, ...s.sessions],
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
      updateReading: (id, patch) =>
        set((s) => ({ readings: s.readings.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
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

      addRabbitHole: (topic, priority = 'med', note) => {
        set((s) => ({
          rabbitHoles: [
            { id: uid(), topic, note, priority, addedAt: Date.now(), explored: false },
            ...s.rabbitHoles,
          ],
        }))
        logActivity('study', 'new rabbit hole', topic)
      },
      updateRabbitHole: (id, patch) =>
        set((s) => ({
          rabbitHoles: s.rabbitHoles.map((x) => (x.id === id ? { ...x, ...patch } : x)),
        })),
      toggleExplored: (id) =>
        set((s) => ({
          rabbitHoles: s.rabbitHoles.map((x) => (x.id === id ? { ...x, explored: !x.explored } : x)),
        })),
      removeRabbitHole: (id) =>
        set((s) => ({ rabbitHoles: s.rabbitHoles.filter((x) => x.id !== id) })),

      addCourse: (name, lectureTotal = 24) => {
        set((s) => ({
          courses: [
            { id: uid(), name, lectureTotal, lecturesDone: 0, createdAt: Date.now() },
            ...s.courses,
          ],
        }))
        logActivity('study', 'new course', name)
      },
      updateCourse: (id, patch) =>
        set((s) => ({ courses: s.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      bumpLectures: (id, delta) => {
        const c = get().courses.find((x) => x.id === id)
        if (!c) return
        const next = Math.max(0, Math.min(c.lectureTotal, c.lecturesDone + delta))
        set((s) => ({
          courses: s.courses.map((x) => (x.id === id ? { ...x, lecturesDone: next } : x)),
        }))
        if (delta > 0) logActivity('study', `lecture ${next}/${c.lectureTotal}`, c.name)
      },
      removeCourse: (id) =>
        set((s) => ({
          courses: s.courses.filter((c) => c.id !== id),
          exams: s.exams.map((e) => (e.courseId === id ? { ...e, courseId: undefined } : e)),
        })),

      addExam: (title, courseId) => {
        set((s) => ({
          exams: [{ id: uid(), title, courseId, createdAt: Date.now() }, ...s.exams],
        }))
        logActivity('study', 'exam added', title)
      },
      updateExam: (id, patch) => {
        const before = get().exams.find((e) => e.id === id)
        set((s) => ({ exams: s.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
        if (before && patch.mark !== undefined && patch.mark !== before.mark)
          logActivity('study', 'exam marked', `${before.title}: ${patch.mark}`)
      },
      removeExam: (id) => set((s) => ({ exams: s.exams.filter((e) => e.id !== id) })),
    }),
    {
      name: 'house:study',
      version: 2,
      migrate: (persisted) => {
        const s = (persisted ?? {}) as Partial<StudyState>
        return {
          ...s,
          courses: s.courses ?? [],
          exams: s.exams ?? [],
          // rabbit holes predate priorities
          rabbitHoles: (s.rabbitHoles ?? []).map((h) => ({ ...h, priority: h.priority ?? 'med' })),
        } as StudyState
      },
    },
  ),
)

export const examPercent = (e: Exam): number | null =>
  e.mark !== undefined && e.outOf ? Math.round((e.mark / e.outOf) * 100) : null
