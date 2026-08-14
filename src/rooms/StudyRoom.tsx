import { useEffect, useMemo, useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import {
  Bar,
  Button,
  Chip,
  DeleteButton,
  Empty,
  Input,
  Panel,
  PanelTitle,
  Select,
  Stat,
  Stepper,
} from '../ui/kit'
import { BarChart } from '../ui/BarChart'
import { PhotoPicker } from '../ui/PhotoPicker'
import { PhotoImg } from '../ui/PhotoImg'
import { roomById } from './registry'
import {
  examPercent,
  useStudy,
  type HolePriority,
  type ReadingKind,
  type ReadingStatus,
} from '../store/study'
import { removeWithUndo } from '../store/undo'
import { dayKey, fmtTimeAgo, lastNDayKeys } from '../lib/dates'

const room = roomById('study')

const TABS = [
  { id: 'desk', label: 'Desk', icon: '⏱️' },
  { id: 'courses', label: 'Courses', icon: '🎓' },
  { id: 'exams', label: 'Exams', icon: '📝' },
  { id: 'library', label: 'Library', icon: '📖' },
  { id: 'holes', label: 'Rabbit Holes', icon: '🕳️' },
]

const STATUSES: ReadingStatus[] = ['to-read', 'reading', 'done']

const KIND_ICON: Record<ReadingKind, string> = {
  book: '📕',
  video: '🎬',
  paper: '📄',
  article: '📰',
}

/* ------------------------------------------------------------------ Desk */

const DeskTab = () => {
  const s = useStudy()
  const [subject, setSubject] = useState('')
  const [notes, setNotes] = useState('')
  const [now, setNow] = useState(Date.now())
  const [manualMin, setManualMin] = useState('')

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
    return s.sessions.filter((x) => keys.has(dayKey(new Date(x.at)))).reduce((a, x) => a + x.minutes, 0)
  }, [s.sessions])

  const prevWeek = useMemo(() => {
    const keys = new Set(lastNDayKeys(14).slice(0, 7))
    return s.sessions.filter((x) => keys.has(dayKey(new Date(x.at)))).reduce((a, x) => a + x.minutes, 0)
  }, [s.sessions])

  const dailyMinutes = useMemo(() => {
    const days = lastNDayKeys(14)
    const totals = new Map<string, number>()
    for (const x of s.sessions) {
      const d = dayKey(new Date(x.at))
      totals.set(d, (totals.get(d) ?? 0) + x.minutes)
    }
    return days.map((d) => ({ label: d.slice(8), value: totals.get(d) ?? 0 }))
  }, [s.sessions])

  return (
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
              Finish &amp; log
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
          value={
            prevWeek === 0
              ? week > 0
                ? '+∞'
                : '0'
              : `${week >= prevWeek ? '+' : ''}${Math.round(((week - prevWeek) / prevWeek) * 100)}%`
          }
        />
        <Stat label="sessions" value={s.sessions.length} />
      </div>

      {s.sessions.length > 0 && (
        <div className="mt-4 rounded-xl border border-line/50 bg-night/30 p-3">
          <p className="mb-2 text-[11px] uppercase tracking-wider text-ink-faint">
            Minutes per day, last 14
          </p>
          <BarChart bars={dailyMinutes} accent={room.accent} unit="minutes" />
        </div>
      )}

      {s.sessions.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {s.sessions.slice(0, 8).map((x) => (
            <li
              key={x.id}
              className="flex items-center gap-3 rounded-xl border border-line/40 bg-night/30 px-3 py-2 text-sm"
            >
              <span className="flex-1 truncate text-ink">{x.subject}</span>
              <span className="tabular-nums text-ink-dim">{x.minutes}m</span>
              <span className="hidden text-xs text-ink-faint sm:inline">{fmtTimeAgo(x.at)}</span>
              <DeleteButton
                label="Delete session"
                onClick={() =>
                  removeWithUndo(`${x.subject} (${x.minutes}m)`, useStudy, ['sessions'], () =>
                    s.removeSession(x.id),
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/* --------------------------------------------------------------- Courses */

const CoursesTab = () => {
  const s = useStudy()
  const [name, setName] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>My courses</PanelTitle>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && name.trim()) {
              s.addCourse(name.trim())
              setName('')
            }
          }}
          placeholder="Course name (Organic Chemistry II…)"
        />
        <Button
          variant="solid"
          accent={room.accent}
          onClick={() => {
            if (!name.trim()) return
            s.addCourse(name.trim())
            setName('')
          }}
        >
          Add course
        </Button>
      </div>

      <div className="mt-4 space-y-2">
        {s.courses.length === 0 && (
          <Empty>No courses yet. Add this semester's and track the lectures as you go.</Empty>
        )}
        {s.courses.map((c) => {
          const pct = c.lectureTotal ? Math.round((c.lecturesDone / c.lectureTotal) * 100) : 0
          const isOpen = open === c.id
          return (
            <div key={c.id} className="overflow-hidden rounded-2xl border border-line/60 bg-night/40">
              <div className="flex gap-3 p-3">
                {c.coverPhotoId ? (
                  <PhotoImg
                    id={c.coverPhotoId}
                    alt={c.name}
                    className="h-20 w-14 shrink-0 rounded-lg object-cover shadow-md"
                  />
                ) : (
                  <span className="grid h-20 w-14 shrink-0 place-items-center rounded-lg border border-line/60 bg-panel-2/60 text-xl">
                    📗
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{c.name}</p>
                      <p className="text-xs text-ink-faint">
                        {[c.code, c.instructor].filter(Boolean).join(' · ') || 'no code set'}
                      </p>
                    </div>
                    <button
                      onClick={() => setOpen(isOpen ? null : c.id)}
                      className="rounded-lg px-2 py-1 text-xs text-ink-faint hover:text-ink"
                    >
                      {isOpen ? 'done' : 'edit'}
                    </button>
                    <DeleteButton
                      label={`Delete ${c.name}`}
                      onClick={() =>
                        removeWithUndo(c.name, useStudy, ['courses', 'exams'], () =>
                          s.removeCourse(c.id),
                        )
                      }
                    />
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="flex-1">
                      <Bar pct={pct} accent={room.accent} />
                      <p className="mt-1 text-[11px] tabular-nums text-ink-faint">
                        {c.lecturesDone} of {c.lectureTotal} lectures · {pct}%
                      </p>
                    </div>
                    <Stepper
                      value={c.lecturesDone}
                      onChange={(v) => s.bumpLectures(c.id, v - c.lecturesDone)}
                      min={0}
                      max={c.lectureTotal}
                      accent={room.accent}
                    />
                  </div>
                </div>
              </div>

              {isOpen && (
                <div className="space-y-2 border-t border-line/40 p-3">
                  <div className="flex gap-3">
                    <PhotoPicker
                      photoId={c.coverPhotoId}
                      onChange={(id) => s.updateCourse(c.id, { coverPhotoId: id })}
                      label="textbook cover"
                      className="h-20 w-14"
                      rounded="rounded-lg"
                    />
                    <div className="flex-1 space-y-2">
                      <Input
                        value={c.name}
                        onChange={(e) => s.updateCourse(c.id, { name: e.target.value })}
                        placeholder="Course name"
                        className="text-sm"
                      />
                      <div className="flex gap-2">
                        <Input
                          value={c.code ?? ''}
                          onChange={(e) => s.updateCourse(c.id, { code: e.target.value })}
                          placeholder="Code"
                          className="!py-1.5 text-xs"
                        />
                        <Input
                          value={c.instructor ?? ''}
                          onChange={(e) => s.updateCourse(c.id, { instructor: e.target.value })}
                          placeholder="Instructor"
                          className="!py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-ink-faint">
                    total lectures
                    <Stepper
                      value={c.lectureTotal}
                      onChange={(v) => s.updateCourse(c.id, { lectureTotal: Math.max(1, v) })}
                      min={1}
                    />
                  </label>
                  <Input
                    value={c.note ?? ''}
                    onChange={(e) => s.updateCourse(c.id, { note: e.target.value })}
                    placeholder="Note — room, exam weighting, anything"
                    className="!py-1.5 text-xs"
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

/* ----------------------------------------------------------------- Exams */

const ExamsTab = () => {
  const s = useStudy()
  const [title, setTitle] = useState('')
  const [courseId, setCourseId] = useState('')

  const sorted = useMemo(
    () => s.exams.slice().sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')),
    [s.exams],
  )

  const marked = sorted.filter((e) => examPercent(e) !== null)
  const avg = marked.length
    ? Math.round(marked.reduce((a, e) => a + (examPercent(e) ?? 0), 0) / marked.length)
    : null

  const colorFor = (pct: number) => (pct >= 80 ? '#84c284' : pct >= 60 ? '#e0b45f' : '#e07070')

  return (
    <Panel accent={room.accent}>
      <PanelTitle
        accent={room.accent}
        right={avg !== null ? <Chip accent={colorFor(avg)} active>average {avg}%</Chip> : undefined}
      >
        Exams
      </PanelTitle>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={courseId} onChange={(e) => setCourseId((e.target as HTMLSelectElement).value)}>
          <option value="">— no course —</option>
          {s.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && title.trim()) {
              s.addExam(title.trim(), courseId || undefined)
              setTitle('')
            }
          }}
          placeholder="Midterm 1, Final…"
        />
        <Button
          variant="solid"
          accent={room.accent}
          onClick={() => {
            if (!title.trim()) return
            s.addExam(title.trim(), courseId || undefined)
            setTitle('')
          }}
        >
          Add exam
        </Button>
      </div>

      {sorted.length === 0 ? (
        <Empty>No exams tracked. Add them as they're scheduled, fill in the mark after.</Empty>
      ) : (
        <div className="mt-4 -mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[560px] border-separate border-spacing-y-1.5 text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-ink-faint">
                <th className="pb-1 pl-3 font-normal">Exam</th>
                <th className="pb-1 font-normal">Course</th>
                <th className="pb-1 font-normal">Date</th>
                <th className="pb-1 font-normal">Lectures</th>
                <th className="pb-1 font-normal">Mark</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((e) => {
                const pct = examPercent(e)
                const course = s.courses.find((c) => c.id === e.courseId)
                return (
                  <tr key={e.id}>
                    <td className="rounded-l-xl border-y border-l border-line/50 bg-night/40 py-2 pl-3">
                      <Input
                        value={e.title}
                        onChange={(ev) => s.updateExam(e.id, { title: ev.target.value })}
                        className="!min-h-0 !border-0 !bg-transparent !px-0 !py-0 text-sm"
                      />
                    </td>
                    <td className="border-y border-line/50 bg-night/40 py-2 pr-2 text-xs text-ink-faint">
                      {course?.name ?? '—'}
                    </td>
                    <td className="border-y border-line/50 bg-night/40 py-2 pr-2">
                      <input
                        type="date"
                        value={e.date ?? ''}
                        onChange={(ev) => s.updateExam(e.id, { date: ev.target.value })}
                        className="rounded-lg border border-line/60 bg-night/60 px-2 py-1 text-xs text-ink outline-none focus:border-candle/60"
                        aria-label="Exam date"
                      />
                    </td>
                    <td className="border-y border-line/50 bg-night/40 py-2 pr-2">
                      <input
                        value={e.lecturesCovered ?? ''}
                        onChange={(ev) =>
                          s.updateExam(e.id, {
                            lecturesCovered: ev.target.value
                              ? Number(ev.target.value.replace(/\D/g, ''))
                              : undefined,
                          })
                        }
                        placeholder="—"
                        inputMode="numeric"
                        className="w-14 rounded-lg border border-line/60 bg-night/60 px-2 py-1 text-center text-xs tabular-nums text-ink outline-none focus:border-candle/60"
                        aria-label="Lectures covered"
                      />
                    </td>
                    <td className="border-y border-line/50 bg-night/40 py-2 pr-2">
                      <div className="flex items-center gap-1">
                        <input
                          value={e.mark ?? ''}
                          onChange={(ev) =>
                            s.updateExam(e.id, {
                              mark: ev.target.value
                                ? Number(ev.target.value.replace(/[^\d.]/g, ''))
                                : undefined,
                            })
                          }
                          placeholder="—"
                          inputMode="decimal"
                          className="w-12 rounded-lg border border-line/60 bg-night/60 px-1.5 py-1 text-center text-xs tabular-nums text-ink outline-none focus:border-candle/60"
                          aria-label="Mark"
                        />
                        <span className="text-xs text-ink-faint">/</span>
                        <input
                          value={e.outOf ?? ''}
                          onChange={(ev) =>
                            s.updateExam(e.id, {
                              outOf: ev.target.value
                                ? Number(ev.target.value.replace(/[^\d.]/g, ''))
                                : undefined,
                            })
                          }
                          placeholder="—"
                          inputMode="decimal"
                          className="w-12 rounded-lg border border-line/60 bg-night/60 px-1.5 py-1 text-center text-xs tabular-nums text-ink outline-none focus:border-candle/60"
                          aria-label="Out of"
                        />
                        {pct !== null && (
                          <span
                            className="ml-1 text-xs font-medium tabular-nums"
                            style={{ color: colorFor(pct) }}
                          >
                            {pct}%
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="rounded-r-xl border-y border-r border-line/50 bg-night/40 pr-2">
                      <DeleteButton
                        label={`Delete ${e.title}`}
                        onClick={() =>
                          removeWithUndo(e.title, useStudy, ['exams'], () => s.removeExam(e.id))
                        }
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}

/* --------------------------------------------------------------- Library */

const LibraryTab = () => {
  const s = useStudy()
  const [rTitle, setRTitle] = useState('')
  const [rUrl, setRUrl] = useState('')
  const [rKind, setRKind] = useState<ReadingKind>('article')
  const [filter, setFilter] = useState<ReadingStatus | 'all'>('all')
  const [view, setView] = useState<'list' | 'table'>('list')

  const visible = s.readings.filter((r) => filter === 'all' || r.status === filter)

  const add = () => {
    if (!rTitle.trim()) return
    s.addReading(rTitle.trim(), rKind, rUrl.trim() || undefined)
    setRTitle('')
    setRUrl('')
  }

  return (
    <Panel accent={room.accent}>
      <PanelTitle
        accent={room.accent}
        right={
          <div className="flex gap-1.5">
            <Chip onClick={() => setView('list')} active={view === 'list'} accent={room.accent}>
              list
            </Chip>
            <Chip onClick={() => setView('table')} active={view === 'table'} accent={room.accent}>
              table
            </Chip>
          </div>
        }
      >
        The Library
      </PanelTitle>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input value={rTitle} onChange={(e) => setRTitle(e.target.value)} placeholder="Article, book, paper…" />
        <Input value={rUrl} onChange={(e) => setRUrl(e.target.value)} placeholder="link (optional)" />
        <div className="flex gap-2">
          <Select value={rKind} onChange={(e) => setRKind((e.target as HTMLSelectElement).value as ReadingKind)}>
            <option value="article">Article</option>
            <option value="book">Book</option>
            <option value="paper">Paper</option>
            <option value="video">Video</option>
          </Select>
          <Button variant="solid" accent={room.accent} onClick={add}>
            Add
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Chip onClick={() => setFilter('all')} active={filter === 'all'} accent={room.accent}>
          all
        </Chip>
        {STATUSES.map((st) => (
          <Chip key={st} onClick={() => setFilter(st)} active={filter === st} accent={room.accent}>
            {st}
          </Chip>
        ))}
      </div>

      {visible.length === 0 ? (
        <Empty>The shelves are empty. Add the next thing you want to read.</Empty>
      ) : view === 'table' ? (
        <div className="mt-4 -mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[620px] border-separate border-spacing-y-1.5 text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-ink-faint">
                <th className="pb-1 pl-3 font-normal">Cover</th>
                <th className="pb-1 font-normal">Title</th>
                <th className="pb-1 font-normal">Author</th>
                <th className="pb-1 font-normal">Kind</th>
                <th className="pb-1 font-normal">Pages</th>
                <th className="pb-1 font-normal">Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td className="rounded-l-xl border-y border-l border-line/50 bg-night/40 py-2 pl-3">
                    <PhotoPicker
                      photoId={r.coverPhotoId}
                      onChange={(id) => s.updateReading(r.id, { coverPhotoId: id })}
                      label="cover"
                      className="h-14 w-10"
                      rounded="rounded-md"
                    />
                  </td>
                  <td className="border-y border-line/50 bg-night/40 py-2 pr-2">
                    <Input
                      value={r.title}
                      onChange={(e) => s.updateReading(r.id, { title: e.target.value })}
                      className="!min-h-0 !border-0 !bg-transparent !px-0 !py-0 text-sm"
                    />
                    {r.url && (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-ink-faint hover:text-candle"
                      >
                        open ↗
                      </a>
                    )}
                  </td>
                  <td className="border-y border-line/50 bg-night/40 py-2 pr-2">
                    <input
                      value={r.author ?? ''}
                      onChange={(e) => s.updateReading(r.id, { author: e.target.value })}
                      placeholder="—"
                      className="w-24 rounded-lg border border-line/60 bg-night/60 px-2 py-1 text-xs text-ink outline-none focus:border-candle/60"
                      aria-label="Author"
                    />
                  </td>
                  <td className="border-y border-line/50 bg-night/40 py-2 pr-2 text-xs text-ink-dim">
                    {KIND_ICON[r.kind]} {r.kind}
                  </td>
                  <td className="border-y border-line/50 bg-night/40 py-2 pr-2">
                    <input
                      value={r.pages ?? ''}
                      onChange={(e) =>
                        s.updateReading(r.id, {
                          pages: e.target.value ? Number(e.target.value.replace(/\D/g, '')) : undefined,
                        })
                      }
                      placeholder="—"
                      inputMode="numeric"
                      className="w-14 rounded-lg border border-line/60 bg-night/60 px-2 py-1 text-center text-xs tabular-nums text-ink outline-none focus:border-candle/60"
                      aria-label="Pages"
                    />
                  </td>
                  <td className="border-y border-line/50 bg-night/40 py-2 pr-2">
                    <Select
                      value={r.status}
                      onChange={(e) =>
                        s.setReadingStatus(r.id, (e.target as HTMLSelectElement).value as ReadingStatus)
                      }
                      className="!min-h-[30px] !py-0.5 text-xs"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="rounded-r-xl border-y border-r border-line/50 bg-night/40 pr-2">
                    <DeleteButton
                      label={`Delete ${r.title}`}
                      onClick={() =>
                        removeWithUndo(r.title, useStudy, ['readings'], () => s.removeReading(r.id))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {visible.map((r) => (
            <li key={r.id} className="rounded-xl border border-line/50 bg-night/40 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs">{KIND_ICON[r.kind]}</span>
                {r.url ? (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 truncate text-sm text-ink hover:underline"
                    style={{ textDecorationColor: room.accent }}
                  >
                    {r.title}
                  </a>
                ) : (
                  <span className="flex-1 truncate text-sm text-ink">{r.title}</span>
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
                <DeleteButton
                  label={`Delete ${r.title}`}
                  onClick={() =>
                    removeWithUndo(r.title, useStudy, ['readings'], () => s.removeReading(r.id))
                  }
                />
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
      )}
    </Panel>
  )
}

/* ---------------------------------------------------------- Rabbit holes */

const HOLE_STYLE: Record<HolePriority, { color: string; label: string; size: number }> = {
  high: { color: '#e0574f', label: 'big · important', size: 150 },
  med: { color: '#e0a93f', label: 'medium · good to know', size: 126 },
  low: { color: '#3fb59a', label: 'small · curiosity', size: 106 },
}

const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)'

const HolesTab = () => {
  const s = useStudy()
  const [topic, setTopic] = useState('')
  const [priority, setPriority] = useState<HolePriority>('med')
  const [editing, setEditing] = useState<string | null>(null)

  const holes = useMemo(
    () =>
      s.rabbitHoles
        .slice()
        .sort(
          (a, b) =>
            Number(a.explored) - Number(b.explored) ||
            HOLE_STYLE[b.priority].size - HOLE_STYLE[a.priority].size,
        ),
    [s.rabbitHoles],
  )

  const add = () => {
    if (!topic.trim()) return
    s.addRabbitHole(topic.trim(), priority)
    setTopic('')
  }

  const active = holes.find((h) => h.id === editing)

  return (
    <>
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Rabbit holes</PanelTitle>
        <p className="mb-3 text-xs text-ink-faint">
          Things you want to go deep on. Size and colour say how big the hole is — tap one to edit it.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="Something you want to understand deeply…"
          />
          <Button variant="solid" accent={room.accent} onClick={add}>
            Dig
          </Button>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {(['high', 'med', 'low'] as HolePriority[]).map((p) => (
            <Chip
              key={p}
              onClick={() => setPriority(p)}
              active={priority === p}
              accent={HOLE_STYLE[p].color}
            >
              {HOLE_STYLE[p].label}
            </Chip>
          ))}
        </div>
      </Panel>

      <Panel>
        {holes.length === 0 ? (
          <Empty>No rabbit holes yet. Park the next thing that makes you curious.</Empty>
        ) : (
          <div className="flex flex-wrap justify-center gap-x-2 gap-y-3 py-2">
            {holes.map((h) => {
              const st = HOLE_STYLE[h.priority]
              return (
                <button
                  key={h.id}
                  onClick={() => setEditing(h.id === editing ? null : h.id)}
                  className="group relative grid place-items-center transition-transform duration-200 active:scale-95"
                  style={{
                    width: st.size,
                    height: st.size * 0.92,
                    opacity: h.explored ? 0.4 : 1,
                  }}
                  aria-label={`Rabbit hole: ${h.topic}`}
                >
                  {/* glow ring */}
                  <span
                    className="absolute inset-0"
                    style={{
                      clipPath: HEX_CLIP,
                      background: st.color,
                      opacity: editing === h.id ? 0.9 : 0.55,
                    }}
                  />
                  {/* inner face */}
                  <span
                    className="absolute"
                    style={{
                      inset: 2,
                      clipPath: HEX_CLIP,
                      background: `linear-gradient(160deg, ${st.color}2e, #14100d 78%)`,
                    }}
                  />
                  <span
                    className="relative z-10 px-4 text-center text-[12px] font-medium leading-tight"
                    style={{
                      color: h.explored ? 'var(--color-ink-faint)' : 'var(--color-ink)',
                      textDecoration: h.explored ? 'line-through' : 'none',
                    }}
                  >
                    {h.topic}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </Panel>

      {active && (
        <Panel accent={HOLE_STYLE[active.priority].color}>
          <PanelTitle
            accent={HOLE_STYLE[active.priority].color}
            right={
              <button onClick={() => setEditing(null)} className="text-xs text-ink-faint hover:text-ink">
                close
              </button>
            }
          >
            Editing
          </PanelTitle>

          <Input
            value={active.topic}
            onChange={(e) => s.updateRabbitHole(active.id, { topic: e.target.value })}
            placeholder="Topic"
          />
          <Input
            value={active.note ?? ''}
            onChange={(e) => s.updateRabbitHole(active.id, { note: e.target.value })}
            placeholder="Why you care / where to start"
            className="mt-2 !py-1.5 text-xs"
          />

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(['high', 'med', 'low'] as HolePriority[]).map((p) => (
              <Chip
                key={p}
                onClick={() => s.updateRabbitHole(active.id, { priority: p })}
                active={active.priority === p}
                accent={HOLE_STYLE[p].color}
              >
                {HOLE_STYLE[p].label}
              </Chip>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Button variant="quiet" onClick={() => s.toggleExplored(active.id)}>
              {active.explored ? '↩ not explored yet' : '✓ explored it'}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const label = active.topic
                setEditing(null)
                removeWithUndo(label, useStudy, ['rabbitHoles'], () => s.removeRabbitHole(active.id))
              }}
            >
              Delete
            </Button>
          </div>
        </Panel>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ Room */

export default function StudyRoom() {
  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) =>
        tab === 'courses' ? (
          <CoursesTab />
        ) : tab === 'exams' ? (
          <ExamsTab />
        ) : tab === 'library' ? (
          <LibraryTab />
        ) : tab === 'holes' ? (
          <HolesTab />
        ) : (
          <DeskTab />
        )
      }
    </TabbedRoom>
  )
}
