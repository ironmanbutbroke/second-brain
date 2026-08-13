import { clear, del, entries, get, set } from 'idb-keyval'

/** Photos are stored as data URLs in IndexedDB, keyed `photo:<id>`. */
const key = (id: string) => `photo:${id}`

export const putPhoto = (id: string, dataUrl: string) => set(key(id), dataUrl)
export const getPhoto = (id: string) => get<string>(key(id))
export const deletePhoto = (id: string) => del(key(id))
export const clearPhotos = () => clear()

export const allPhotos = async (): Promise<Record<string, string>> => {
  const out: Record<string, string> = {}
  for (const [k, v] of await entries<string, string>()) {
    if (typeof k === 'string' && k.startsWith('photo:')) out[k.slice(6)] = v
  }
  return out
}

export const restorePhotos = async (photos: Record<string, string>) => {
  for (const [id, dataUrl] of Object.entries(photos)) await putPhoto(id, dataUrl)
}

/**
 * Deleting a photo only drops its reference, so Undo can put it back. This
 * sweeps blobs nothing points at any more — run at startup, long after any
 * undo window has closed.
 */
export const gcPhotos = async (referenced: Set<string>) => {
  for (const [k] of await entries<string, string>()) {
    if (typeof k === 'string' && k.startsWith('photo:') && !referenced.has(k.slice(6))) {
      await del(k)
    }
  }
}

/**
 * Shrink an image file to a max dimension and re-encode as JPEG so a phone
 * photo doesn't eat 8MB of storage. Returns a data URL.
 */
export const fileToScaledDataUrl = (file: File, maxDim = 1400, quality = 0.82): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('That file is not an image we can read'))
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas unavailable'))
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
