import { useMemo, useState } from 'react'
import { RoomShell } from '../ui/RoomShell'
import { Bar, Button, Empty, Input, Panel, PanelTitle, Select, Stat } from '../ui/kit'
import { roomById } from './registry'
import { useGym, type LiftEntry } from '../store/gym'
import { fmtTimeAgo } from '../lib/dates'

const room = roomById('gym')

/** Tiny inline sparkline of weight progression for one exercise. */
const Spark = ({ entries, accent }: { entries: LiftEntry[]; accent: string }) => {
  const points = entries.slice().reverse() // oldest first
  if (points.length < 2) return null
  const w = 180
  const h = 40
  const weights = points.map((p) => p.weight)
  const min = Math.min(...weights)
  const max = Math.max(...weights)
  const span = max - min || 1
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w
    const y = h - ((p.weight - min) / span) * (h - 6) - 3
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-full max-w-[280px]" preserveAspectRatio="none" aria-hidden>
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke={accent}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={coords[coords.length - 1].split(',')[0]}
        cy={coords[coords.length - 1].split(',')[1]}
        r="2.5"
        fill={accent}
      />
    </svg>
  )
}

export default function GymRoom() {
  const g = useGym()
  const [progName, setProgName] = useState('')
  const [progCount, setProgCount] = useState(12)

  const [exercise, setExercise] = useState('')
  const [weight, setWeight] = useState('')
  const [sets, setSets] = useState('3')
  const [reps, setReps] = useState('8')

  const byExercise = useMemo(() => {
    const map = new Map<string, LiftEntry[]>()
    for (const l of g.lifts) {
      const key = l.exercise.trim().toLowerCase()
      const arr = map.get(key) ?? []
      arr.push(l)
      map.set(key, arr)
    }
    return [...map.entries()].sort((a, b) => b[1][0].at - a[1][0].at)
  }, [g.lifts])

  const knownExercises = useMemo(
    () => [...new Set(g.lifts.map((l) => l.exercise))].slice(0, 12),
    [g.lifts],
  )

  return (
    <RoomShell room={room}>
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
                  <button
                    onClick={() => g.removeProgram(p.id)}
                    aria-label="Delete program"
                    className="text-ink-faint hover:text-red-400"
                  >
                    ✕
                  </button>
                </div>
                <Bar pct={pct} accent={room.accent} />
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.sessions.map((x, i) => (
                    <button
                      key={x.id}
                      onClick={() => g.toggleProgramSession(p.id, x.id)}
                      title={x.label}
                      aria-label={`${p.name} ${x.label}`}
                      className="grid h-8 w-8 place-items-center rounded-lg border text-xs tabular-nums transition-all active:scale-90"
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
      </Panel>

      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Weights</PanelTitle>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            placeholder="Exercise"
            list="known-exercises"
          />
          <datalist id="known-exercises">
            {knownExercises.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
          <div className="flex gap-2">
            <Input
              value={weight}
              onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="kg"
              inputMode="decimal"
              className="sm:w-20"
            />
            <Input
              value={sets}
              onChange={(e) => setSets(e.target.value.replace(/\D/g, ''))}
              placeholder="sets"
              inputMode="numeric"
              className="sm:w-20"
            />
            <Input
              value={reps}
              onChange={(e) => setReps(e.target.value.replace(/\D/g, ''))}
              placeholder="reps"
              inputMode="numeric"
              className="sm:w-20"
            />
            <Button
              variant="solid"
              accent={room.accent}
              disabled={!exercise.trim() || !weight}
              onClick={() => {
                g.logLift(exercise.trim(), Number(weight), Number(sets) || 1, Number(reps) || 1)
                setWeight('')
              }}
            >
              Log
            </Button>
          </div>
        </div>

        {g.lifts.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="entries" value={g.lifts.length} />
            <Stat label="exercises" value={byExercise.length} />
            <Stat
              label="heaviest"
              value={`${Math.max(...g.lifts.map((l) => l.weight))}kg`}
            />
          </div>
        )}

        <div className="mt-4 space-y-3">
          {byExercise.length === 0 && (
            <Empty>No lifts logged. Every number here is proof you showed up.</Empty>
          )}
          {byExercise.map(([key, entries]) => {
            const latest = entries[0]
            const first = entries[entries.length - 1]
            const delta = latest.weight - first.weight
            return (
              <div key={key} className="rounded-xl border border-line/50 bg-night/40 p-3">
                <div className="flex items-baseline gap-3">
                  <span className="flex-1 text-sm capitalize text-ink">{latest.exercise}</span>
                  <span className="text-sm tabular-nums" style={{ color: room.accent }}>
                    {latest.weight}kg × {latest.sets}×{latest.reps}
                  </span>
                  {entries.length > 1 && (
                    <span
                      className="text-xs tabular-nums"
                      style={{ color: delta >= 0 ? '#84c284' : '#e07070' }}
                    >
                      {delta >= 0 ? '+' : ''}
                      {delta}kg
                    </span>
                  )}
                </div>
                <Spark entries={entries} accent={room.accent} />
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {entries.slice(0, 6).map((e) => (
                    <span
                      key={e.id}
                      className="group inline-flex items-center gap-1 rounded-md border border-line/50 px-1.5 py-0.5 text-[11px] text-ink-dim"
                    >
                      {e.weight}kg · {fmtTimeAgo(e.at)}
                      <button
                        onClick={() => g.removeLift(e.id)}
                        aria-label="Delete entry"
                        className="text-ink-faint hover:text-red-400"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </Panel>
    </RoomShell>
  )
}
