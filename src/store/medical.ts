import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { addDays, dayKey, todayKey } from '../lib/dates'
import { logActivity } from './activity'

/* ------------------------------------------------------------- Case files */

export interface Differential {
  id: string
  name: string
  /** null = still open, true = ruled in, false = ruled out */
  verdict: boolean | null
  reasoning?: string
}

export interface CaseFile {
  id: string
  complaint: string
  /** the one-liner: "34F, 3 days of pleuritic chest pain" */
  oneLiner?: string
  findings: string[]
  differentials: Differential[]
  tests: string[]
  diagnosis?: string
  lesson?: string
  closed: boolean
  createdAt: number
  closedAt?: number
}

/* -------------------------------------------------------------- Flashcards */

/** Leitner boxes: a correct answer moves up a box, a miss drops to box 1. */
export const BOX_INTERVALS = [1, 2, 4, 8, 16] as const
export const MAX_BOX = BOX_INTERVALS.length

export interface Flashcard {
  id: string
  deck: string
  front: string
  back: string
  box: number // 1..5
  dueOn: string // dayKey
  reviews: number
  lapses: number
  createdAt: number
}

/* ------------------------------------------------------ Drugs & conditions */

export type RefKind = 'drug' | 'condition'

export interface RefCard {
  id: string
  kind: RefKind
  name: string
  category?: string // drug class / system
  mechanism?: string
  indications?: string
  adverse?: string
  notes?: string
  createdAt: number
}

interface MedicalState {
  cases: CaseFile[]
  cards: Flashcard[]
  refs: RefCard[]

  addCase: (complaint: string) => void
  updateCase: (id: string, patch: Partial<Omit<CaseFile, 'id' | 'createdAt'>>) => void
  addDifferential: (caseId: string, name: string) => void
  setVerdict: (caseId: string, diffId: string, verdict: boolean | null) => void
  setReasoning: (caseId: string, diffId: string, reasoning: string) => void
  moveDifferential: (caseId: string, diffId: string, dir: -1 | 1) => void
  removeDifferential: (caseId: string, diffId: string) => void
  closeCase: (id: string) => void
  removeCase: (id: string) => void

  addCard: (deck: string, front: string, back: string) => void
  updateCard: (id: string, patch: Partial<Omit<Flashcard, 'id' | 'createdAt'>>) => void
  reviewCard: (id: string, got: boolean) => void
  removeCard: (id: string) => void

  addRef: (kind: RefKind, name: string) => void
  updateRef: (id: string, patch: Partial<Omit<RefCard, 'id' | 'createdAt'>>) => void
  removeRef: (id: string) => void
}

export const useMedical = create<MedicalState>()(
  persist(
    (set, get) => ({
      cases: [],
      cards: [],
      refs: [],

      addCase: (complaint) => {
        set((s) => ({
          cases: [
            {
              id: uid(),
              complaint,
              findings: [],
              differentials: [],
              tests: [],
              closed: false,
              createdAt: Date.now(),
            },
            ...s.cases,
          ],
        }))
        logActivity('clinic', 'new case', complaint)
      },

      updateCase: (id, patch) =>
        set((s) => ({ cases: s.cases.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

      addDifferential: (caseId, name) =>
        set((s) => ({
          cases: s.cases.map((c) =>
            c.id === caseId
              ? {
                  ...c,
                  differentials: [...c.differentials, { id: uid(), name, verdict: null }],
                }
              : c,
          ),
        })),

      setVerdict: (caseId, diffId, verdict) => {
        const c = get().cases.find((x) => x.id === caseId)
        const d = c?.differentials.find((x) => x.id === diffId)
        set((s) => ({
          cases: s.cases.map((x) =>
            x.id === caseId
              ? {
                  ...x,
                  differentials: x.differentials.map((dd) =>
                    dd.id === diffId ? { ...dd, verdict } : dd,
                  ),
                }
              : x,
          ),
        }))
        if (c && d && verdict !== null)
          logActivity('clinic', verdict ? 'ruled in' : 'ruled out', `${c.complaint} — ${d.name}`)
      },

      setReasoning: (caseId, diffId, reasoning) =>
        set((s) => ({
          cases: s.cases.map((x) =>
            x.id === caseId
              ? {
                  ...x,
                  differentials: x.differentials.map((dd) =>
                    dd.id === diffId ? { ...dd, reasoning } : dd,
                  ),
                }
              : x,
          ),
        })),

      moveDifferential: (caseId, diffId, dir) =>
        set((s) => ({
          cases: s.cases.map((c) => {
            if (c.id !== caseId) return c
            const list = [...c.differentials]
            const i = list.findIndex((d) => d.id === diffId)
            const j = i + dir
            if (i < 0 || j < 0 || j >= list.length) return c
            ;[list[i], list[j]] = [list[j], list[i]]
            return { ...c, differentials: list }
          }),
        })),

      removeDifferential: (caseId, diffId) =>
        set((s) => ({
          cases: s.cases.map((c) =>
            c.id === caseId
              ? { ...c, differentials: c.differentials.filter((d) => d.id !== diffId) }
              : c,
          ),
        })),

      closeCase: (id) => {
        const c = get().cases.find((x) => x.id === id)
        set((s) => ({
          cases: s.cases.map((x) =>
            x.id === id
              ? { ...x, closed: !x.closed, closedAt: !x.closed ? Date.now() : undefined }
              : x,
          ),
        }))
        if (c && !c.closed)
          logActivity('clinic', 'case closed', c.diagnosis ? `${c.complaint} → ${c.diagnosis}` : c.complaint)
      },

      removeCase: (id) => set((s) => ({ cases: s.cases.filter((c) => c.id !== id) })),

      addCard: (deck, front, back) => {
        set((s) => ({
          cards: [
            {
              id: uid(),
              deck,
              front,
              back,
              box: 1,
              dueOn: todayKey(),
              reviews: 0,
              lapses: 0,
              createdAt: Date.now(),
            },
            ...s.cards,
          ],
        }))
        logActivity('clinic', `card added to ${deck}`, front)
      },

      updateCard: (id, patch) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

      reviewCard: (id, got) => {
        const card = get().cards.find((c) => c.id === id)
        if (!card) return
        const box = got ? Math.min(MAX_BOX, card.box + 1) : 1
        const dueOn = dayKey(addDays(new Date(), BOX_INTERVALS[box - 1]))
        set((s) => ({
          cards: s.cards.map((c) =>
            c.id === id
              ? {
                  ...c,
                  box,
                  dueOn,
                  reviews: c.reviews + 1,
                  lapses: got ? c.lapses : c.lapses + 1,
                }
              : c,
          ),
        }))
      },

      removeCard: (id) => set((s) => ({ cards: s.cards.filter((c) => c.id !== id) })),

      addRef: (kind, name) => {
        set((s) => ({ refs: [{ id: uid(), kind, name, createdAt: Date.now() }, ...s.refs] }))
        logActivity('clinic', `added ${kind}`, name)
      },

      updateRef: (id, patch) =>
        set((s) => ({ refs: s.refs.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),

      removeRef: (id) => set((s) => ({ refs: s.refs.filter((r) => r.id !== id) })),
    }),
    { name: 'house:medical', version: 1 },
  ),
)

export const dueCards = (cards: Flashcard[], day = todayKey()): Flashcard[] =>
  cards.filter((c) => c.dueOn <= day)

export const decksOf = (cards: Flashcard[]): string[] => [...new Set(cards.map((c) => c.deck))].sort()
