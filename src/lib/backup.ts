import { allPhotos, clearPhotos, restorePhotos } from './photos'
import { useSettings } from '../store/settings'

/**
 * Every persisted store writes to a `house:*` localStorage key.
 * A backup is those keys plus the IndexedDB photo blobs, in one JSON file.
 */
const STORE_KEYS = [
  'house:activity',
  'house:todos',
  'house:planning',
  'house:study',
  'house:work',
  'house:gym',
  'house:gallery',
  'house:dreams',
  'house:studio',
  'house:utility',
  'house:settings',
  'house:ritual',
  'house:medical',
] as const

export interface Backup {
  format: 'second-brain-house'
  version: 1
  exportedAt: string
  stores: Record<string, unknown>
  photos: Record<string, string>
}

export const buildBackup = async (includeApiKey: boolean): Promise<Backup> => {
  const stores: Record<string, unknown> = {}
  for (const key of STORE_KEYS) {
    const raw = localStorage.getItem(key)
    if (!raw) continue
    try {
      const parsed = JSON.parse(raw)
      if (!includeApiKey && key === 'house:settings' && parsed?.state) {
        parsed.state = { ...parsed.state, apiKey: '' }
      }
      stores[key] = parsed
    } catch {
      // a corrupt key shouldn't sink the whole backup
    }
  }
  return {
    format: 'second-brain-house',
    version: 1,
    exportedAt: new Date().toISOString(),
    stores,
    photos: await allPhotos(),
  }
}

export const downloadBackup = async (includeApiKey: boolean) => {
  const backup = await buildBackup(includeApiKey)
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `house-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  // recorded after the file is handed over, so the Hall's nudge tracks real exports
  useSettings.getState().markBackedUp()
}

export const restoreBackup = async (file: File): Promise<void> => {
  const text = await file.text()
  let data: Backup
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  if (data?.format !== 'second-brain-house') {
    throw new Error('That does not look like a House backup file.')
  }
  for (const [key, value] of Object.entries(data.stores ?? {})) {
    if (!key.startsWith('house:')) continue
    localStorage.setItem(key, JSON.stringify(value))
  }
  if (data.photos) await restorePhotos(data.photos)
}

export const wipeEverything = async () => {
  for (const key of STORE_KEYS) localStorage.removeItem(key)
  await clearPhotos()
}
