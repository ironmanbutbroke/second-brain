import { create } from 'zustand'

/**
 * One-slot undo. Every destructive action snapshots the slices it touches
 * before running, so undoing is just putting the snapshot back — no per-store
 * "unremove" logic to write or keep in sync.
 */
export interface UndoEntry {
  id: number
  label: string
  restore: () => void
  at: number
}

interface UndoState {
  entry: UndoEntry | null
  push: (label: string, restore: () => void) => void
  undo: () => void
  dismiss: () => void
}

let seq = 0

export const useUndo = create<UndoState>((set, get) => ({
  entry: null,
  push: (label, restore) => set({ entry: { id: ++seq, label, restore, at: Date.now() } }),
  undo: () => {
    const e = get().entry
    if (!e) return
    e.restore()
    set({ entry: null })
  },
  dismiss: () => set({ entry: null }),
}))

/** Minimal shape of a zustand store, so this works with any of ours. */
interface StoreLike<S> {
  getState: () => S
  setState: (partial: Partial<S>) => void
}

/**
 * Run a destructive action with undo attached.
 *
 * `keys` are the state slices the action mutates — they're shallow-copied
 * before it runs and restored verbatim if the user taps Undo.
 *
 *   removeWithUndo('$50 earned', useUtility, ['money'], () =>
 *     useUtility.getState().removeMoney(id))
 */
export const removeWithUndo = <S extends object, K extends keyof S>(
  label: string,
  store: StoreLike<S>,
  keys: K[],
  action: () => void,
) => {
  const before = {} as Pick<S, K>
  const state = store.getState()
  for (const k of keys) before[k] = state[k]

  action()

  useUndo.getState().push(label, () => store.setState(before as Partial<S>))
}
