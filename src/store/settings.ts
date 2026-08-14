import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface ReviewAnswer {
  id: string
  question: string
  answer: string
  at: number
}

interface SettingsState {
  /** Anthropic API key — stored only in this browser, never sent anywhere but api.anthropic.com */
  apiKey: string
  ownerName: string
  /** cached AI weekly review so it survives reloads */
  lastReview: { text: string; at: number } | null
  reviewAnswers: ReviewAnswer[]
  /** when the last backup file was exported — the Hall nudges if it's stale */
  lastBackupAt: number | null
  setApiKey: (k: string) => void
  setOwnerName: (n: string) => void
  setLastReview: (text: string) => void
  addReviewAnswer: (question: string, answer: string) => void
  markBackedUp: () => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      apiKey: '',
      ownerName: '',
      lastReview: null,
      reviewAnswers: [],
      lastBackupAt: null,
      setApiKey: (k) => set({ apiKey: k.trim() }),
      setOwnerName: (n) => set({ ownerName: n }),
      setLastReview: (text) => set({ lastReview: { text, at: Date.now() } }),
      addReviewAnswer: (question, answer) =>
        set((s) => ({
          reviewAnswers: [
            { id: `${Date.now()}`, question, answer, at: Date.now() },
            ...s.reviewAnswers,
          ].slice(0, 100),
        })),
      markBackedUp: () => set({ lastBackupAt: Date.now() }),
    }),
    { name: 'house:settings', version: 1 },
  ),
)
