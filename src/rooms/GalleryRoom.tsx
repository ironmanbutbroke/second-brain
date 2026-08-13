import { useRef, useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Button, Chip, Empty, Input, Panel, PanelTitle } from '../ui/kit'
import { removeWithUndo } from '../store/undo'
import { PhotoImg } from '../ui/PhotoImg'
import { roomById } from './registry'
import { useGallery } from '../store/gallery'
import { fileToScaledDataUrl } from '../lib/photos'

const room = roomById('gallery')

const TABS = [
  { id: 'wall', label: 'The wall', icon: '\u{1F5BC}\uFE0F' },
  { id: 'pinned', label: 'Pinned', icon: '\u{1F4CC}' },
]

export default function GalleryRoom() {
  const g = useGallery()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [zoom, setZoom] = useState<string | null>(null)
  const [tagFilter, setTagFilter] = useState<string | null>(null)

  const allTags = [...new Set(g.photos.flatMap((p) => p.tags))]
  const visibleFor = (tab: string) => {
    const base = tab === 'pinned' ? g.photos.filter((p) => p.pinned) : g.photos
    return tagFilter ? base.filter((p) => p.tags.includes(tagFilter)) : base
  }

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setBusy(true)
    setError('')
    try {
      const tagList = tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      for (const file of Array.from(files)) {
        const dataUrl = await fileToScaledDataUrl(file)
        await g.addPhoto(dataUrl, caption, tagList)
      }
      setCaption('')
      setTags('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add that picture.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const addPanel = (
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Add a vibe</PanelTitle>
        <p className="mb-3 text-xs text-ink-faint">
          Pictures of the life you want. Pin your favorites and they'll hang on the wall in the Hall.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption (optional)" />
          <Input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="tags, comma, separated"
            className="sm:w-56"
          />
          <Button variant="solid" accent={room.accent} disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'Adding…' : '＋ Pick photos'}
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

        {allTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Chip onClick={() => setTagFilter(null)} active={tagFilter === null} accent={room.accent}>
              all
            </Chip>
            {allTags.map((t) => (
              <Chip key={t} onClick={() => setTagFilter(t)} active={tagFilter === t} accent={room.accent}>
                {t}
              </Chip>
            ))}
          </div>
        )}
      </Panel>
  )

  const wallPanel = (tab: string) => {
    const visible = visibleFor(tab)
    return (
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>
          {tab === 'pinned' ? 'On the hall wall' : 'The wall'}{' '}
          {visible.length > 0 && <span className="text-sm text-ink-faint">· {visible.length}</span>}
        </PanelTitle>

        {visible.length === 0 ? (
          <Empty>
            {tab === 'pinned'
              ? 'Nothing pinned yet. Tap the pin on a photo and it hangs in the Hall.'
              : "Nothing on the wall yet. Add pictures of places, bodies, rooms, work — the life you're aiming at."}
          </Empty>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {visible.map((p) => (
              <figure
                key={p.id}
                className="group relative overflow-hidden rounded-xl border border-line/60 bg-night/40"
              >
                <button onClick={() => setZoom(p.id)} className="block w-full" aria-label={p.caption || 'Open photo'}>
                  <PhotoImg id={p.id} alt={p.caption || 'vibe'} className="aspect-square w-full object-cover" />
                </button>

                <button
                  onClick={() => g.togglePinned(p.id)}
                  aria-label={p.pinned ? 'Unpin from hall' : 'Pin to hall'}
                  className="absolute left-1.5 top-1.5 rounded-lg px-1.5 py-1 text-sm backdrop-blur-sm transition-colors"
                  style={{
                    background: p.pinned ? `${room.accent}dd` : 'rgba(20,16,13,0.6)',
                  }}
                >
                  {p.pinned ? '📌' : '📍'}
                </button>
<button
                  onClick={() =>
                    removeWithUndo(p.caption || 'a photo', useGallery, ['photos'], () =>
                      g.removePhoto(p.id),
                    )
                  }
                  aria-label="Delete photo"
                  className="absolute right-1.5 top-1.5 rounded-lg bg-night/70 px-1.5 py-1 text-xs text-ink-dim backdrop-blur-sm transition-colors hover:text-red-400"
                >
                  ✕
                </button>

                {p.caption && (
                  <figcaption className="truncate px-2 py-1.5 text-[11px] text-ink-dim">{p.caption}</figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
      </Panel>
    )
  }

  const overlay = zoom && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-night/90 p-4 backdrop-blur-sm"
          onClick={() => setZoom(null)}
          role="dialog"
          aria-modal="true"
        >
          <PhotoImg id={zoom} alt="vibe" className="max-h-[85vh] max-w-full rounded-2xl object-contain" />
          <button
            className="mt-4 text-sm text-ink-dim hover:text-ink"
            onClick={() => setZoom(null)}
          >
            close
          </button>
        </div>
    )

  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (
        <>
          {tab === 'wall' && addPanel}
          {wallPanel(tab)}
          {overlay}
        </>
      )}
    </TabbedRoom>
  )
}
