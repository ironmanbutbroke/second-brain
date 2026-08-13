import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/id'
import { logActivity } from './activity'
import { putPhoto } from '../lib/photos'

/**
 * Photo *metadata* lives in localStorage (small, synchronous).
 * The image bytes themselves live in IndexedDB keyed by the same id —
 * localStorage would blow its ~5MB quota after two or three photos.
 */
export interface PhotoMeta {
  id: string
  caption: string
  tags: string[]
  pinned: boolean
  addedAt: number
}

interface GalleryState {
  photos: PhotoMeta[]
  addPhoto: (dataUrl: string, caption: string, tags: string[]) => Promise<void>
  updatePhoto: (id: string, patch: Partial<Omit<PhotoMeta, 'id'>>) => void
  togglePinned: (id: string) => void
  removePhoto: (id: string) => void
}

export const useGallery = create<GalleryState>()(
  persist(
    (set) => ({
      photos: [],
      addPhoto: async (dataUrl, caption, tags) => {
        const id = uid()
        await putPhoto(id, dataUrl)
        set((s) => ({
          photos: [{ id, caption, tags, pinned: false, addedAt: Date.now() }, ...s.photos],
        }))
        logActivity('gallery', 'added a vibe', caption || 'a picture')
      },
      updatePhoto: (id, patch) =>
        set((s) => ({ photos: s.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      togglePinned: (id) =>
        set((s) => ({ photos: s.photos.map((p) => (p.id === id ? { ...p, pinned: !p.pinned } : p)) })),
      /**
       * Only the reference is dropped — the blob stays in IndexedDB so Undo
       * can bring the photo back. Orphans are swept at startup by gcPhotos().
       */
      removePhoto: (id) => set((s) => ({ photos: s.photos.filter((p) => p.id !== id) })),
    }),
    { name: 'house:gallery', version: 1 },
  ),
)
