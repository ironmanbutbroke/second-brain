import { useMemo, useRef, useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Button, Chip, Empty, Input, Panel, PanelTitle } from '../ui/kit'
import { removeWithUndo } from '../store/undo'
import { PhotoImg } from '../ui/PhotoImg'
import { roomById } from './registry'
import { useGallery, type PhotoMeta } from '../store/gallery'
import { fileToScaledDataUrl } from '../lib/photos'

const room = roomById('gallery')

const TABS = [
  { id: 'wall', label: 'Pins', icon: '\u{1F4CC}' },
  { id: 'boards', label: 'Boards', icon: '\u{1F5C2}️' },
  { id: 'pinned', label: 'On the hall wall', icon: '\u{1F5BC}️' },
]

/**
 * Masonry, the way a pin board actually looks: CSS columns, photos at their
 * natural aspect ratio, tight gutters. A square grid crops every picture to
 * the same shape, which is exactly what makes a grid feel like a spreadsheet.
 */
const Pins = ({
  photos,
  onOpen,
}: {
  photos: PhotoMeta[]
  onOpen: (id: string) => void
}) => {
  const g = useGallery()

  return (
    <div className="columns-2 gap-2 sm:columns-3 lg:columns-4 [column-fill:_balance]">
      {photos.map((p) => (
        <figure
          key={p.id}
          className="group relative mb-2 break-inside-avoid overflow-hidden rounded-2xl border border-line/60 bg-night/40"
        >
          <button
            onClick={() => onOpen(p.id)}
            className="block w-full"
            aria-label={p.caption || 'Open photo'}
          >
            <PhotoImg
              id={p.id}
              alt={p.caption || 'vibe'}
              className="h-auto w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <button
            onClick={() => g.togglePinned(p.id)}
            aria-label={p.pinned ? 'Unpin from hall' : 'Pin to hall'}
            className="absolute left-1.5 top-1.5 rounded-lg px-1.5 py-1 text-sm backdrop-blur-sm transition-colors"
            style={{ background: p.pinned ? `${room.accent}dd` : 'rgba(20,16,13,0.6)' }}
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

          {(p.caption || p.tags.length > 0) && (
            <figcaption className="px-2 py-1.5">
              {p.caption && <p className="truncate text-[11px] text-ink-dim">{p.caption}</p>}
              {p.tags.length > 0 && (
                <p className="truncate text-[10px] text-ink-faint">
                  {p.tags.map((t) => `#${t}`).join(' ')}
                </p>
              )}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
}

export default function GalleryRoom() {
  const g = useGallery()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [zoom, setZoom] = useState<string | null>(null)
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [board, setBoard] = useState<string | null>(null)

  const allTags = useMemo(
    () => [...new Set(g.photos.flatMap((p) => p.tags))].sort(),
    [g.photos],
  )

  const boards = useMemo(
    () =>
      allTags.map((t) => ({
        tag: t,
        photos: g.photos.filter((p) => p.tags.includes(t)),
      })),
    [allTags, g.photos],
  )

  const untagged = g.photos.filter((p) => p.tags.length === 0)
  const zoomed = zoom ? g.photos.find((p) => p.id === zoom) : undefined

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
      <PanelTitle accent={room.accent}>Save a pin</PanelTitle>
      <p className="mb-3 text-xs text-ink-faint">
        Pictures of the life you want. Tags become boards; pin your favorites and they hang on the
        wall in the Hall.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Caption (optional)"
        />
        <Input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="boards: travel, gym, home"
          className="sm:w-56"
        />
        <Button
          variant="solid"
          accent={room.accent}
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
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
            <Chip
              key={t}
              onClick={() => setTagFilter(t)}
              active={tagFilter === t}
              accent={room.accent}
            >
              {t}
            </Chip>
          ))}
        </div>
      )}
    </Panel>
  )

  const pinsPanel = () => {
    const visible = tagFilter ? g.photos.filter((p) => p.tags.includes(tagFilter)) : g.photos
    return (
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>
          {tagFilter ? `#${tagFilter}` : 'Everything'}{' '}
          {visible.length > 0 && <span className="text-sm text-ink-faint">· {visible.length}</span>}
        </PanelTitle>
        {visible.length === 0 ? (
          <Empty>
            Nothing here yet. Add pictures of places, bodies, rooms, work — the life you're aiming
            at.
          </Empty>
        ) : (
          <Pins photos={visible} onOpen={setZoom} />
        )}
      </Panel>
    )
  }

  const boardsPanel = () => {
    if (board) {
      const photos = g.photos.filter((p) => p.tags.includes(board))
      return (
        <Panel accent={room.accent}>
          <PanelTitle
            accent={room.accent}
            right={
              <Button variant="quiet" onClick={() => setBoard(null)}>
                ← all boards
              </Button>
            }
          >
            #{board} <span className="text-sm text-ink-faint">· {photos.length}</span>
          </PanelTitle>
          <Pins photos={photos} onOpen={setZoom} />
        </Panel>
      )
    }

    return (
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Boards</PanelTitle>
        {boards.length === 0 ? (
          <Empty>No boards yet. Tag a photo and it becomes a board automatically.</Empty>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {boards.map((b) => (
              <button
                key={b.tag}
                onClick={() => setBoard(b.tag)}
                className="group overflow-hidden rounded-2xl border border-line/60 bg-night/40 text-left transition-transform hover:-translate-y-0.5"
              >
                {/* a cover collage — one big, three small, like a real board */}
                <div className="grid aspect-[4/3] grid-cols-3 grid-rows-3 gap-px bg-line/40">
                  {b.photos[0] ? (
                    <PhotoImg
                      id={b.photos[0].id}
                      alt=""
                      className="col-span-2 row-span-3 h-full w-full object-cover"
                    />
                  ) : (
                    <div className="col-span-2 row-span-3 bg-panel-2" />
                  )}
                  {[1, 2, 3].map((i) =>
                    b.photos[i] ? (
                      <PhotoImg
                        key={i}
                        id={b.photos[i].id}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div key={i} className="bg-panel-2" />
                    ),
                  )}
                </div>
                <div className="px-2.5 py-2">
                  <p className="truncate text-sm text-ink">{b.tag}</p>
                  <p className="text-[11px] text-ink-faint">
                    {b.photos.length} pin{b.photos.length === 1 ? '' : 's'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {untagged.length > 0 && (
          <p className="mt-3 text-xs text-ink-faint">
            {untagged.length} pin{untagged.length === 1 ? '' : 's'} with no board yet.
          </p>
        )}
      </Panel>
    )
  }

  const pinnedPanel = () => {
    const visible = g.photos.filter((p) => p.pinned)
    return (
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>
          On the hall wall{' '}
          {visible.length > 0 && <span className="text-sm text-ink-faint">· {visible.length}</span>}
        </PanelTitle>
        {visible.length === 0 ? (
          <Empty>Nothing pinned yet. Tap the pin on a photo and it hangs in the Hall.</Empty>
        ) : (
          <Pins photos={visible} onOpen={setZoom} />
        )}
      </Panel>
    )
  }

  /* Full-bleed viewer with everything you'd want to do to a pin. */
  const overlay = zoomed && (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-night/95 p-4 backdrop-blur-sm"
      onClick={() => setZoom(null)}
      role="dialog"
      aria-modal="true"
    >
      <PhotoImg
        id={zoomed.id}
        alt={zoomed.caption || 'vibe'}
        className="max-h-[72vh] max-w-full rounded-2xl object-contain"
      />
      <div
        className="w-full max-w-md rounded-2xl border border-line bg-panel/90 p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <Input
          value={zoomed.caption}
          onChange={(e) => g.updatePhoto(zoomed.id, { caption: e.target.value })}
          placeholder="Caption"
          className="text-sm"
        />
        <Input
          value={zoomed.tags.join(', ')}
          onChange={(e) =>
            g.updatePhoto(zoomed.id, {
              tags: e.target.value
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }
          placeholder="boards, comma, separated"
          className="mt-2 text-sm"
        />
        <div className="mt-2 flex gap-2">
          <Button
            variant="ghost"
            accent={room.accent}
            className="flex-1"
            onClick={() => g.togglePinned(zoomed.id)}
          >
            {zoomed.pinned ? '📌 pinned to hall' : '📍 pin to hall'}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              removeWithUndo(zoomed.caption || 'a photo', useGallery, ['photos'], () =>
                g.removePhoto(zoomed.id),
              )
              setZoom(null)
            }}
          >
            Delete
          </Button>
          <Button variant="quiet" onClick={() => setZoom(null)}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (
        <>
          {tab === 'wall' && addPanel}
          {tab === 'wall' && pinsPanel()}
          {tab === 'boards' && boardsPanel()}
          {tab === 'pinned' && pinnedPanel()}
          {overlay}
        </>
      )}
    </TabbedRoom>
  )
}
