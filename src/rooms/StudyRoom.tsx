import { useEffect, useMemo, useState } from 'react'
import { RoomShell } from '../ui/RoomShell'
import { Button, Chip, Empty, Input, Panel, PanelTitle, Select, Stat } from '../ui/kit'
import { roomById } from './registry'
import { useStudy, type ReadingKind, type ReadingStatus } from '../store/study'
import { fmtTimeAgo, lastNDayKeys, dayKey } from '../lib/dates'

const room = roomById('study')

const STATUSES: ReadingStatus[] = ['to-read', 'reading', 'done']

export default function StudyRoom() {
  const s = useStudy()
  const [subject, setSubject] = useState('')
  const [notes, setNotes] = useState('')
  const [now, setNow] = useState(Date.now())
  const [manualMin, setManualMin] = useState('')

  const [rTitle, setRTitle] = useState('')
  const [rUrl, setRUrl] = useState('')
  const [rKind, setRKind] = useState<ReadingKind>('article')
  const [filter, setFilter] = useState<ReadingStatus | 'all'>('all')

  const [hole, setHole] = useState('')

  // tick the live timer
  useEffect(() => {
    if (!s.activeSession) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [s.activeSession])

  const elapsed = s.activeSession ? Math.floor((now - s.activeSession.startedAt) / 1000) : 0
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  const week = useMemo(() => {
    const keys = new Set(lastNDayKeys(7))
    return s.sessions
      .filter((x) => keys.has(dayKey(new Date(x.at))))
      .reduce((a, x) => a + x.minutes, 0)
  }, [s.sessions])

  const prevWeek = useMemo(() => {
    const keys = new Set(lastNDayKeys(14).slice(0, 7))
    return s.sessions
      .filter((x) => keys.has(dayKey(new Date(x.at))))
      .reduce((a, x) => a + x.minutes, 0)
  }, [s.sessions])

  const visibleReadings = s.readings.filter((r) => filter === 'all' || r.status === filter)

  return (
    <RoomShell room={room}>
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Study desk</PanelTitle>

        {s.activeSession ? (
          <div className="rounded-2xl border border-line bg-night/50 p-5 text-center">
            <p className="text-sm text-ink-dim">studying</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-xl" style={{ color: room.accent }}>
              {s.activeSession.subject}
            </p>
            <p className="candle-flicker my-3 text-5xl font-light tabular-nums text-ink">
              {mm}:{ss}
            </p>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What are you learning? (optional)"
              className="mb-3"
            />
            <div className="flex justify-center gap-2">
              <Button
                variant="solid"
                accent={room.accent}
                onClick={() => {
                  s.stopSession(notes)
                  setNotes('')
                  setSubject('')
                }}
              >
                Finish & log
              </Button>
              <Button variant="quiet" onClick={s.cancelSession}>
                Discard
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && subject.trim() && s.startSession(subject.trim())}
                placeholder="What are you studying?"
              />
              <Button
                variant="solid"
                accent={room.accent}
                disabled={!subject.trim()}
                onClick={() => s.startSession(subject.trim())}
              >
                ▶ Start timer
              </Button>
            </div>
            <div className="mt-2 flex gap-2">
              <Input
                value={manualMin}
                onChange={(e) => setManualMin(e.target.value.replace(/\D/g, ''))}
                placeholder="or log minutes already done"
                inputMode="numeric"
              />
              <Button
                disabled={!subject.trim() || !manualMin}
                onClick={() => {
                  s.logSession(subject.trim(), Number(manualMin))
                  setManualMin('')
                  setSubject('')
                }}
              >
                Log
              </Button>
            </div>
          </>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Stat label="min this week" value={week} />
          <Stat
            label="vs last week"
            value={`${prevWeek === 0 ? (week > 0 ? '+∞' : '0') : `${week >= prevWeek ? '+' : ''}${Math.round(((week - prevWeek) / prevWeek) * 100)}%`}`}
          />
          <Stat label="sessions" value={s.sessions.length} />
        </div>

        {s.sessions.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {s.sessions.slice(0, 6).map((x) => (
              <li
                key={x.id}
                className="group flex items-center gap-3 rounded-xl border border-line/40 bg-night/30 px-3 py-2 text-sm"
              >
                <span className="flex-1 text-ink">{x.subject}</span>
                {x.notes && <span className="hidden truncate text-xs text-ink-faint sm:block">{x.notes}</span>}
                <span className="tabular-nums text-ink-dim">{x.minutes}m</span>
                <span className="text-xs text-ink-faint">{fmtTimeAgo(x.at)}</span>
                <button
                  onClick={() => s.removeSession(x.id)}
                  aria-label="Delete session"
                  className="text-ink-faint opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel accent={room.accent}>
        <PanelTitle
          accent={room.accent}
          right={
            <div className="flex gap-1.5">
              <Chip onClick={() => setFilter('all')} active={filter === 'all'} accent={room.accent}>
                all
              </Chip>
              {STATUSES.map((st) => (
                <Chip key={st} onClick={() => setFilter(st)} active={filter === st} accent={room.accent}>
                  {st}
                </Chip>
              ))}
            </div>
          }
        >
          The Library
        </PanelTitle>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={rTitle}
            onChange={(e) => setRTitle(e.target.value)}
            placeholder="Article, book, paper…"
          />
          <Input value={rUrl} onChange={(e) => setRUrl(e.target.value)} placeholder="link (optional)" />
          <div className="flex gap-2">
            <Select
              value={rKind}
              onChange={(e) => setRKind((e.target as HTMLSelectElement).value as ReadingKind)}
            >
              <option value="article">Article</option>
              <option value="book">Book</option>
              <option value="paper">Paper</option>
              <option value="video">Video</option>
            </Select>
            <Button
              variant="solid"
              accent={room.accent}
              onClick={() => {
                if (!rTitle.trim()) return
                s.addReading(rTitle.trim(), rKind, rUrl.trim() || undefined)
                setRTitle('')
                setRUrl('')
              }}
            >
              Add
            </Button>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {visibleReadings.length === 0 && (
            <Empty>The shelves are empty. Add the next thing you want to read.</Empty>
          )}
          {visibleReadings.map((r) => (
            <li key={r.id} className="group rounded-xl border border-line/50 bg-night/40 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs">{r.kind === 'book' ? '📕' : r.kind === 'video' ? '🎬' : r.kind === 'paper' ? '📄' : '📰'}</span>
                {r.url ? (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 text-sm text-ink hover:underline"
                    style={{ textDecorationColor: room.accent }}
                  >
                    {r.title}
                  </a>
                ) : (
                  <span className="flex-1 text-sm text-ink">{r.title}</span>
                )}
                <Select
                  value={r.status}
                  onChange={(e) =>
                    s.setReadingStatus(r.id, (e.target as HTMLSelectElement).value as ReadingStatus)
                  }
                  className="!min-h-[32px] !py-1 text-xs"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
                <button
                  onClick={() => s.removeReading(r.id)}
                  aria-label="Delete reading"
                  className="text-ink-faint opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
                >
                  ✕
                </button>
              </div>
              {r.status === 'done' && (
                <Input
                  value={r.takeaway ?? ''}
                  onChange={(e) => s.setTakeaway(r.id, e.target.value)}
                  placeholder="One thing you took from it…"
                  className="mt-2 !py-1.5 text-xs"
                />
              )}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Rabbit holes</PanelTitle>
        <p className="mb-3 text-xs text-ink-faint">
          Headlines and topics you want to go deep on later. Park them here so they stop rattling around.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={hole}
            onChange={(e) => setHole(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && hole.trim()) {
                s.addRabbitHole(hole.trim())
                setHole('')
              }
            }}
            placeholder="Something you want to understand deeply…"
          />
          <Button
            variant="solid"
            accent={room.accent}
            onClick={() => {
              if (!hole.trim()) return
              s.addRabbitHole(hole.trim())
              setHole('')
            }}
          >
            Park it
          </Button>
        </div>
        <ul className="mt-4 flex flex-wrap gap-2">
          {s.rabbitHoles.length === 0 && <Empty>No rabbit holes parked yet.</Empty>}
          {s.rabbitHoles.map((h) => (
            <li key={h.id} className="group flex items-center gap-1.5 rounded-full border border-line/60 bg-night/40 py-1 pl-3 pr-2">
              <button
                onClick={() => s.toggleExplored(h.id)}
                className={`text-sm ${h.explored ? 'text-ink-faint line-through' : 'text-ink'}`}
              >
                {h.topic}
              </button>
              <button
                onClick={() => s.removeRabbitHole(h.id)}
                aria-label="Remove"
                className="text-xs text-ink-faint hover:text-red-400"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    </RoomShell>
  )
}
