import { useMemo, useState } from 'react'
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
import { PhotoPicker } from '../ui/PhotoPicker'
import { PhotoImg } from '../ui/PhotoImg'
import { roomById } from './registry'
import {
  exercisesInSplit,
  useGym,
  type Exercise,
  type LiftEntry,
  type MealLabel,
  type SplitId,
} from '../store/gym'
import { removeWithUndo } from '../store/undo'
import { dayKey, fmtDay, fmtTimeAgo, lastNDayKeys, todayKey } from '../lib/dates'
import { BarChart } from '../ui/BarChart'

const room = roomById('gym')

const TABS = [
  { id: 'course', label: 'Course', icon: '📋' },
  { id: 'exercises', label: 'Exercises', icon: '🏋️' },
  { id: 'meals', label: 'Meals', icon: '🍽️' },
]

const MEAL_LABELS: MealLabel[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
const MEAL_ICON: Record<MealLabel, string> = {
  Breakfast: '🌅',
  Lunch: '🌤️',
  Dinner: '🌙',
  Snack: '🍎',
}

/** Tiny weight-progression line for one exercise. */
const Spark = ({ entries, accent }: { entries: LiftEntry[]; accent: string }) => {
  const points = entries.slice().reverse()
  if (points.length < 2) return null
  const w = 180
  const h = 32
  const weights = points.map((p) => p.weight)
  const min = Math.min(...weights)
  const span = Math.max(...weights) - min || 1
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w
    const y = h - ((p.weight - min) / span) * (h - 6) - 3
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const [lx, ly] = coords[coords.length - 1].split(',')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-full max-w-[220px]" preserveAspectRatio="none" aria-hidden>
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke={accent}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lx} cy={ly} r="2.5" fill={accent} />
    </svg>
  )
}

const ExerciseCard = ({ ex, lifts }: { ex: Exercise; lifts: LiftEntry[] }) => {
  const g = useGym()
  const [open, setOpen] = useState(false)

  const history = useMemo(
    () => lifts.filter((l) => l.exercise.trim().toLowerCase() === ex.name.trim().toLowerCase()),
    [lifts, ex.name],
  )
  const first = history[history.length - 1]
  const delta = first ? ex.weight - first.weight : 0

  return (
    <li className="overflow-hidden rounded-2xl border border-line/60 bg-night/40">
      <div className="flex items-center gap-3 p-3">
        {ex.photoId ? (
          <PhotoImg
            id={ex.photoId}
            alt={ex.name}
            className="h-14 w-14 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-line/60 bg-panel-2/60 text-xl">
            🏋️
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{ex.name}</p>
          <p className="text-xs text-ink-faint">
            {ex.sets} × {ex.reps}
            {delta !== 0 && (
              <span style={{ color: delta > 0 ? '#84c284' : '#e07070' }}>
                {'  '}
                {delta > 0 ? '+' : ''}
                {delta}kg
              </span>
            )}
          </p>
          <Spark entries={history} accent={room.accent} />
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <Stepper
            value={ex.weight}
            onChange={(v) => g.setExerciseWeight(ex.id, v)}
            step={2.5}
            suffix="kg"
            accent={room.accent}
          />
          <div className="flex items-center">
            <button
              onClick={() => setOpen((v) => !v)}
              className="rounded-lg px-2 py-1 text-xs text-ink-faint hover:text-ink"
            >
              {open ? 'done' : 'edit'}
            </button>
            <DeleteButton
              label={`Delete ${ex.name}`}
              onClick={() =>
                removeWithUndo(ex.name, useGym, ['exercises'], () => g.removeExercise(ex.id))
              }
            />
          </div>
        </div>
      </div>

      {open && (
        <div className="space-y-3 border-t border-line/40 p-3">
          <div className="flex gap-3">
            <PhotoPicker
              photoId={ex.photoId}
              onChange={(id) => g.updateExercise(ex.id, { photoId: id })}
              label="exercise photo"
            />
            <div className="flex-1 space-y-2">
              <Input
                value={ex.name}
                onChange={(e) => g.updateExercise(ex.id, { name: e.target.value })}
                placeholder="Exercise name"
                className="text-sm"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-ink-faint">
                  sets
                  <Stepper
                    value={ex.sets}
                    onChange={(v) => g.updateExercise(ex.id, { sets: v })}
                    min={1}
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs text-ink-faint">
                  reps
                  <Stepper
                    value={ex.reps}
                    onChange={(v) => g.updateExercise(ex.id, { reps: v })}
                    min={1}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={ex.split}
              onChange={(e) =>
                g.updateExercise(ex.id, { split: (e.target as HTMLSelectElement).value as SplitId })
              }
              className="!min-h-[36px] !py-1.5 text-xs"
            >
              {g.splits.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} — {s.name}
                </option>
              ))}
            </Select>
            <Button variant="quiet" onClick={() => g.moveExercise(ex.id, -1)}>
              ↑
            </Button>
            <Button variant="quiet" onClick={() => g.moveExercise(ex.id, 1)}>
              ↓
            </Button>
          </div>

          <Input
            value={ex.note ?? ''}
            onChange={(e) => g.updateExercise(ex.id, { note: e.target.value })}
            placeholder="Note — form cues, machine number, anything"
            className="!py-1.5 text-xs"
          />
        </div>
      )}
    </li>
  )
}

const ExercisesTab = () => {
  const g = useGym()
  const [split, setSplit] = useState<SplitId>('A')
  const [name, setName] = useState('')
  const [renaming, setRenaming] = useState(false)

  const current = g.splits.find((s) => s.id === split)!
  const list = exercisesInSplit(g.exercises, split)

  const add = () => {
    if (!name.trim()) return
    g.addExercise(name.trim(), split)
    setName('')
  }

  return (
    <Panel accent={room.accent}>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {g.splits.map((s) => {
          const on = s.id === split
          const count = g.exercises.filter((e) => e.split === s.id).length
          return (
            <button
              key={s.id}
              onClick={() => {
                setSplit(s.id)
                setRenaming(false)
              }}
              className="rounded-2xl border p-3 text-left transition-all active:scale-[0.98]"
              style={{
                borderColor: on ? room.accent : 'var(--color-line)',
                background: on ? `${room.accent}14` : 'transparent',
                boxShadow: on ? `0 0 24px -12px ${room.accent}` : 'none',
              }}
            >
              <div
                className="font-[family-name:var(--font-display)] text-2xl leading-none"
                style={{ color: on ? room.accent : 'var(--color-ink-dim)' }}
              >
                {s.id}
              </div>
              <div className="mt-1.5 text-[11px] leading-snug text-ink-faint">{s.name}</div>
              <div className="mt-1 text-[10px] text-ink-faint/70">
                {count} exercise{count === 1 ? '' : 's'}
              </div>
            </button>
          )
        })}
      </div>

      <PanelTitle
        accent={room.accent}
        right={
          <button
            onClick={() => setRenaming((v) => !v)}
            className="text-xs text-ink-faint hover:text-ink"
          >
            {renaming ? 'done' : 'rename'}
          </button>
        }
      >
        {split} · {current.name}
      </PanelTitle>

      {renaming && (
        <Input
          value={current.name}
          onChange={(e) => g.renameSplit(split, e.target.value)}
          placeholder="What this day covers"
          className="mb-3 text-sm"
        />
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder={`Add an exercise to ${split}…`}
        />
        <Button variant="solid" accent={room.accent} onClick={add}>
          Add
        </Button>
      </div>

      <ul className="mt-4 space-y-2">
        {list.length === 0 && (
          <Empty>
            Nothing in {split} yet. Add the exercises you're actually doing — weights go up from
            here.
          </Empty>
        )}
        {list.map((ex) => (
          <ExerciseCard key={ex.id} ex={ex} lifts={g.lifts} />
        ))}
      </ul>
    </Panel>
  )
}

const MealsTab = () => {
  const g = useGym()
  const [label, setLabel] = useState<MealLabel>('Breakfast')
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5))
  const [items, setItems] = useState('')

  const byDay = useMemo(() => {
    const map = new Map<string, typeof g.meals>()
    for (const m of g.meals) {
      const arr = map.get(m.day) ?? []
      arr.push(m)
      map.set(m.day, arr)
    }
    return [...map.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([day, meals]) => [day, meals.sort((a, b) => a.time.localeCompare(b.time))] as const)
  }, [g.meals])

  const add = () => {
    const list = items
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
    if (list.length === 0) return
    g.addMeal(label, time, list)
    setItems('')
  }

  return (
    <>
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>What you ate</PanelTitle>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            value={label}
            onChange={(e) => setLabel((e.target as HTMLSelectElement).value as MealLabel)}
          >
            {MEAL_LABELS.map((l) => (
              <option key={l} value={l}>
                {MEAL_ICON[l]} {l}
              </option>
            ))}
          </Select>
          <Input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="sm:w-32"
            aria-label="Time"
          />
          <Input
            value={items}
            onChange={(e) => setItems(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="eggs, toast, coffee"
          />
          <Button variant="solid" accent={room.accent} onClick={add}>
            Log
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-ink-faint">Separate foods with commas.</p>
      </Panel>

      {byDay.length === 0 ? (
        <Panel>
          <Empty>No meals logged yet. Start with today — it's easier than you'd think.</Empty>
        </Panel>
      ) : (
        byDay.map(([day, meals]) => (
          <Panel key={day} accent={room.accent}>
            <PanelTitle
              accent={room.accent}
              right={<span className="text-xs text-ink-faint">{meals.length} meals</span>}
            >
              {day === todayKey() ? 'Today' : fmtDay(day)}
            </PanelTitle>
            <ul className="space-y-2">
              {meals.map((m) => (
                <li
                  key={m.id}
                  className="flex items-start gap-3 rounded-xl border border-line/50 bg-night/40 p-3"
                >
                  <span className="text-lg">{MEAL_ICON[m.label]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink-faint">
                      {m.label} · {m.time}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.items.map((food, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 rounded-full border border-line/60 py-0.5 pl-2.5 pr-1 text-xs text-ink-dim"
                        >
                          {food}
                          <button
                            onClick={() =>
                              g.updateMeal(m.id, { items: m.items.filter((_, j) => j !== i) })
                            }
                            aria-label={`Remove ${food}`}
                            className="px-0.5 text-ink-faint hover:text-red-400"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                  <DeleteButton
                    label={`Delete ${m.label}`}
                    onClick={() =>
                      removeWithUndo(`${m.label} ${m.time}`, useGym, ['meals'], () =>
                        g.removeMeal(m.id),
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          </Panel>
        ))
      )}
    </>
  )
}

const CourseTab = () => {
  const g = useGym()
  const [progName, setProgName] = useState('')
  const [progCount, setProgCount] = useState(12)

  const dailyVolume = useMemo(() => {
    const days = lastNDayKeys(14)
    const totals = new Map<string, number>()
    for (const l of g.lifts) {
      const d = dayKey(new Date(l.at))
      totals.set(d, (totals.get(d) ?? 0) + l.weight * l.sets * l.reps)
    }
    return days.map((d) => ({ label: d.slice(8), value: totals.get(d) ?? 0 }))
  }, [g.lifts])

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>Course in progress</PanelTitle>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={progName}
          onChange={(e) => setProgName(e.target.value)}
          placeholder="Program name (PPL 6-week, Couch to 5K…)"
        />
        <div className="flex gap-2">
          <Select
            value={String(progCount)}
            onChange={(e) => setProgCount(Number((e.target as HTMLSelectElement).value))}
            aria-label="Number of sessions"
          >
            {[4, 6, 8, 10, 12, 16, 20, 24, 30, 36].map((n) => (
              <option key={n} value={n}>
                {n} sessions
              </option>
            ))}
          </Select>
          <Button
            variant="solid"
            accent={room.accent}
            onClick={() => {
              if (!progName.trim()) return
              g.addProgram(progName.trim(), progCount)
              setProgName('')
            }}
          >
            Start
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {g.programs.length === 0 && (
          <Empty>No program running. Add one and tick each session as you finish it.</Empty>
        )}
        {g.programs.map((p) => {
          const done = p.sessions.filter((x) => x.done).length
          const pct = Math.round((done / p.sessions.length) * 100)
          return (
            <div key={p.id} className="rounded-xl border border-line/50 bg-night/40 p-3">
              <div className="mb-2 flex items-center gap-3">
                <span className="flex-1 text-sm text-ink">{p.name}</span>
                <span className="text-xs tabular-nums text-ink-dim">
                  {done}/{p.sessions.length} · {pct}%
                </span>
                <DeleteButton
                  label={`Delete ${p.name}`}
                  onClick={() =>
                    removeWithUndo(p.name, useGym, ['programs'], () => g.removeProgram(p.id))
                  }
                />
              </div>
              <Bar pct={pct} accent={room.accent} />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.sessions.map((x, i) => (
                  <button
                    key={x.id}
                    onClick={() => g.toggleProgramSession(p.id, x.id)}
                    title={x.label}
                    aria-label={`${p.name} ${x.label}`}
                    className="grid h-9 w-9 place-items-center rounded-lg border text-xs tabular-nums transition-all active:scale-90"
                    style={{
                      borderColor: x.done ? room.accent : 'var(--color-line)',
                      background: x.done ? room.accent : 'transparent',
                      color: x.done ? '#14100d' : 'var(--color-ink-faint)',
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {g.lifts.length > 0 && (
        <div className="mt-5 border-t border-line/50 pt-4">
          <p className="mb-2 text-[11px] uppercase tracking-wider text-ink-faint">Recent lifts</p>
          <div className="mb-3 grid grid-cols-3 gap-2">
            <Stat label="entries" value={g.lifts.length} />
            <Stat label="exercises" value={new Set(g.lifts.map((l) => l.exercise)).size} />
            <Stat label="heaviest" value={`${Math.max(...g.lifts.map((l) => l.weight))}kg`} />
          </div>

          {/* Tonnage, not weight: sets × reps × kg is the number that actually
              tells you whether the week was bigger than the last one. */}
          <div className="mb-3 rounded-xl border border-line/50 bg-night/30 p-3">
            <p className="mb-2 text-[11px] uppercase tracking-wider text-ink-faint">
              Volume per day, last 14
            </p>
            <BarChart bars={dailyVolume} accent={room.accent} unit="kg lifted" />
          </div>

          <ul className="space-y-1.5">
            {g.lifts.slice(0, 8).map((l) => (
              <li
                key={l.id}
                className="flex items-center gap-3 rounded-xl border border-line/40 bg-night/30 px-3 py-2 text-sm"
              >
                <span className="flex-1 capitalize text-ink-dim">{l.exercise}</span>
                <Chip accent={room.accent}>
                  {l.weight}kg ×{l.sets}×{l.reps}
                </Chip>
                <span className="text-xs text-ink-faint">{fmtTimeAgo(l.at)}</span>
                <DeleteButton
                  label="Delete lift"
                  onClick={() =>
                    removeWithUndo(`${l.exercise} ${l.weight}kg`, useGym, ['lifts'], () =>
                      g.removeLift(l.id),
                    )
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  )
}

export default function GymRoom() {
  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) =>
        tab === 'exercises' ? <ExercisesTab /> : tab === 'meals' ? <MealsTab /> : <CourseTab />
      }
    </TabbedRoom>
  )
}
