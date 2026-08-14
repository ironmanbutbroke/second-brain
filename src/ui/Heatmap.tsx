import { useMemo } from 'react'
import { useActivity, type ActivityEvent } from '../store/activity'
import { roomById, type RoomId } from '../rooms/registry'
import { addDays, dayKey, fmtDay, todayKey } from '../lib/dates'

const WEEKS = 18

interface Cell {
  day: string
  count: number
  /** the room that got the most out of you that day, for the tint */
  room?: RoomId
}

const buildCells = (log: ActivityEvent[]): Cell[] => {
  const counts = new Map<string, Map<RoomId, number>>()
  for (const e of log) {
    const d = dayKey(new Date(e.at))
    const rooms = counts.get(d) ?? new Map<RoomId, number>()
    rooms.set(e.room, (rooms.get(e.room) ?? 0) + 1)
    counts.set(d, rooms)
  }

  // Start on the Sunday that begins the window, so columns are clean weeks.
  const today = new Date()
  const start = addDays(today, -(WEEKS * 7 - 1))
  start.setDate(start.getDate() - start.getDay())

  const cells: Cell[] = []
  for (let i = 0; ; i++) {
    const d = addDays(start, i)
    if (dayKey(d) > todayKey()) break
    const rooms = counts.get(dayKey(d))
    let top: RoomId | undefined
    let best = 0
    let total = 0
    if (rooms)
      for (const [r, n] of rooms) {
        total += n
        if (n > best) {
          best = n
          top = r
        }
      }
    cells.push({ day: dayKey(d), count: total, room: top })
  }
  return cells
}

/** Consecutive days ending today (or yesterday, if today is still young). */
const streakOf = (lit: Set<string>): number => {
  let n = 0
  let i = lit.has(todayKey()) ? 0 : 1
  for (;; i++) {
    const d = dayKey(addDays(new Date(), -i))
    if (!lit.has(d)) break
    n++
    if (n > 800) break
  }
  return n
}

const longestRun = (cells: Cell[]): number => {
  let best = 0
  let run = 0
  for (const c of cells) {
    run = c.count > 0 ? run + 1 : 0
    if (run > best) best = run
  }
  return best
}

/**
 * The momentum wall. The activity log was only being used for "last thing per
 * room" — this makes the whole record visible at once, which is the part that
 * actually keeps you going.
 */
export const Heatmap = () => {
  const log = useActivity((s) => s.log)
  const cells = useMemo(() => buildCells(log), [log])

  const lit = useMemo(() => new Set(cells.filter((c) => c.count > 0).map((c) => c.day)), [cells])
  const max = Math.max(1, ...cells.map((c) => c.count))
  const streak = streakOf(lit)
  const best = longestRun(cells)

  const thisWeek = cells.slice(-7).reduce((a, c) => a + c.count, 0)
  const lastWeek = cells.slice(-14, -7).reduce((a, c) => a + c.count, 0)
  const delta = thisWeek - lastWeek

  // columns of 7, oldest first
  const columns: Cell[][] = []
  for (let i = 0; i < cells.length; i += 7) columns.push(cells.slice(i, i + 7))

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <span className="text-sm text-ink">
          <span className="text-xl font-semibold tabular-nums text-candle">{streak}</span>{' '}
          <span className="text-ink-faint">day{streak === 1 ? '' : 's'} lit</span>
        </span>
        <span className="text-xs text-ink-faint">best run {best}</span>
        <span className="text-xs text-ink-faint">
          this week {thisWeek}
          {lastWeek > 0 && (
            <span style={{ color: delta >= 0 ? '#84c284' : '#e07070' }}>
              {' '}
              ({delta >= 0 ? '+' : ''}
              {delta} vs last)
            </span>
          )}
        </span>
      </div>

      <div className="mt-3 overflow-x-auto pb-1">
        <div className="flex gap-[3px]">
          {columns.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-[3px]">
              {col.map((c) => {
                const accent = c.room ? roomById(c.room).accent : '#f0b866'
                const intensity = c.count === 0 ? 0 : 0.25 + 0.75 * Math.min(1, c.count / max)
                return (
                  <div
                    key={c.day}
                    title={`${fmtDay(c.day)} — ${c.count} thing${c.count === 1 ? '' : 's'}`}
                    className="h-[11px] w-[11px] shrink-0 rounded-[3px]"
                    style={{
                      background: c.count === 0 ? 'rgba(237,227,210,0.075)' : accent,
                      opacity: c.count === 0 ? 1 : intensity,
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-1.5 text-[10px] text-ink-faint">
        {WEEKS} weeks · each square is a day, tinted by the room you used most
      </p>
    </div>
  )
}
