import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { todayKey } from '../lib/dates'
import { logActivity } from './activity'

export type Priority = 'low' | 'med' | 'high'

export interface Todo {
  id: string
  text: string
  priority: Priority
  day: string // dayKey the task belongs to
  done: boolean
  doneAt?: number
  createdAt: number
}

interface TodoState {
  todos: Todo[]
  addTodo: (text: string, priority?: Priority, day?: string) => void
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
  carryToToday: (id: string) => void
  clearDone: (day: string) => void
}

export const useTodos = create<TodoState>()(
  persist(
    (set, get) => ({
      todos: [],
      addTodo: (text, priority = 'med', day = todayKey()) => {
        set((s) => ({
          todos: [
            { id: uid(), text, priority, day, done: false, createdAt: Date.now() },
            ...s.todos,
          ],
        }))
        logActivity('todo', 'added task', text)
      },
      toggleTodo: (id) => {
        const t = get().todos.find((x) => x.id === id)
        set((s) => ({
          todos: s.todos.map((x) =>
            x.id === id ? { ...x, done: !x.done, doneAt: !x.done ? Date.now() : undefined } : x,
          ),
        }))
        if (t && !t.done) logActivity('todo', 'completed', t.text)
      },
      removeTodo: (id) => set((s) => ({ todos: s.todos.filter((x) => x.id !== id) })),
      carryToToday: (id) =>
        set((s) => ({
          todos: s.todos.map((x) => (x.id === id ? { ...x, day: todayKey() } : x)),
        })),
      clearDone: (day) =>
        set((s) => ({ todos: s.todos.filter((x) => !(x.done && x.day === day)) })),
    }),
    { name: 'house:todos', version: 1 },
  ),
)
