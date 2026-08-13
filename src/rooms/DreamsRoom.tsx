import { useMemo, useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Bar, Button, DeleteButton, Empty, Input, Panel, PanelTitle, Stat } from '../ui/kit'
import { removeWithUndo } from '../store/undo'
import { roomById } from './registry'
import { goalProgress, useDreams } from '../store/dreams'
import { daysBetween, fmtDay, todayKey } from '../lib/dates'

const room = roomById('dreams')

const TABS = [
  { id: 'chasing', label: 'Chasing', icon: '\u{1F3AF}' },
  { id: 'won', label: 'Trophies', icon: '\u{1F3C6}' },
]

export default function DreamsRoom() {
  const d = useDreams()
  const [title, setTitle] = useState('')
  const [why, setWhy] = useState('')
  const [target, setTarget] = useState('')
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({})

  const open = d.goals.filter((g) => !g.achieved)
  const won = d.goals.filter((g) => g.achieved)

  // A rotating nudge drawn from the user's own goals — not generic motivation.
  const nudge = useMemo(() => {
    if (open.length === 0) return null
    const g = open[new Date().getDate() % open.length]
    const pct = goalProgress(g)
    if (g.targetDate) {
      const left = daysBetween(todayKey(), g.targetDate)
      if (left >= 0)
        return `“${g.title}” — ${left} day${left === 1 ? '' : 's'} left, ${pct}% there. You can do better than yesterday.`
      return `“${g.title}” — the date passed. Move it, or move on it.`
    }
    return `“${g.title}” — ${pct}% there. Small step today counts.`
  }, [open])

  const chasingPanel = (
    <>
      {nudge && (
        <div
          className="candle-flicker rounded-2xl border p-4 text-center"
          style={{ borderColor: `${room.accent}44`, background: `${room.accent}0d` }}
        >
          <p className="font-[family-name:var(--font-display)] text-base" style={{ color: room.accent }}>
            {nudge}
          </p>
        </div>
      )}

      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>What you're going after</PanelTitle>

        <div className="space-y-2">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A future achievement…" />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Why it matters to you" />
            <Input
              type="date"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="sm:w-44"
              aria-label="Target date"
            />
            <Button
              variant="solid"
              accent={room.accent}
              onClick={() => {
                if (!title.trim()) return
                d.addGoal(title.trim(), why.trim(), target || undefined)
                setTitle('')
                setWhy('')
                setTarget('')
              }}
            >
              Add goal
            </Button>
          </div>
        </div>

        {d.goals.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="chasing" value={open.length} />
            <Stat label="achieved" value={won.length} />
            <Stat
              label="avg progress"
              value={`${open.length ? Math.round(open.reduce((a, g) => a + goalProgress(g), 0) / open.length) : 0}%`}
            />
          </div>
        )}

        <div className="mt-4 space-y-3">
          {open.length === 0 && (
            <Empty>No goals set. Write down the version of you that you're building toward.</Empty>
          )}
          {open.map((g) => {
            const pct = goalProgress(g)
            const left = g.targetDate ? daysBetween(todayKey(), g.targetDate) : null
            return (
              <div key={g.id} className="rounded-xl border border-line/50 bg-night/40 p-3">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink">{g.title}</p>
                    {g.why && <p className="mt-0.5 text-xs italic text-ink-faint">{g.why}</p>}
                  </div>
                  {g.targetDate && (
                    <span
                      className="shrink-0 text-[11px] tabular-nums"
                      style={{ color: left !== null && left < 0 ? '#e07070' : 'var(--color-ink-dim)' }}
                    >
                      {left !== null && left >= 0 ? `${left}d left` : 'overdue'} · {fmtDay(g.targetDate)}
                    </span>
                  )}
                  <DeleteButton
                    label={`Delete ${g.title}`}
                    onClick={() => removeWithUndo(g.title, useDreams, ['goals'], () => d.removeGoal(g.id))}
                  />
                </div>

                <div className="mt-2.5">
                  <Bar pct={pct} accent={room.accent} />
                </div>

                <ul className="mt-2.5 space-y-1">
                  {g.milestones.map((m) => (
                    <li key={m.id} className="group flex items-center gap-2">
                      <button
                        onClick={() => d.toggleMilestone(g.id, m.id)}
                        aria-label={m.done ? 'Undo milestone' : 'Complete milestone'}
                        className="grid h-5 w-5 shrink-0 place-items-center rounded border transition-colors"
                        style={{
                          borderColor: m.done ? room.accent : 'var(--color-line)',
                          background: m.done ? room.accent : 'transparent',
                        }}
                      >
                        {m.done && <span className="text-[10px] text-night">✓</span>}
                      </button>
                      <span className={`flex-1 text-xs ${m.done ? 'text-ink-faint line-through' : 'text-ink-dim'}`}>
                        {m.text}
                      </span>
                      <DeleteButton
                        label={`Remove ${m.text}`}
                        onClick={() =>
                          removeWithUndo(m.text, useDreams, ['goals'], () =>
                            d.removeMilestone(g.id, m.id),
                          )
                        }
                      />
                    </li>
                  ))}
                </ul>

                <div className="mt-2 flex gap-2">
                  <Input
                    value={milestoneDrafts[g.id] ?? ''}
                    onChange={(e) => setMilestoneDrafts((s) => ({ ...s, [g.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      const v = (milestoneDrafts[g.id] ?? '').trim()
                      if (e.key === 'Enter' && v) {
                        d.addMilestone(g.id, v)
                        setMilestoneDrafts((s) => ({ ...s, [g.id]: '' }))
                      }
                    }}
                    placeholder="Add a step…"
                    className="!py-1.5 text-xs"
                  />
                  <Button variant="quiet" onClick={() => d.achieveGoal(g.id)}>
                    🏆 Achieved
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </Panel>
    </>
  )

  const wonPanel = (
        <Panel accent={room.accent}>
          <PanelTitle accent={room.accent}>The trophy wall</PanelTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            {won.map((g) => (
              <div
                key={g.id}
                className="group flex items-center gap-3 rounded-xl border p-3"
                style={{ borderColor: `${room.accent}44`, background: `${room.accent}0d` }}
              >
                <span className="text-2xl">🏆</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{g.title}</p>
                  {g.achievedAt && (
                    <p className="text-[11px] text-ink-faint">
                      {new Date(g.achievedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => d.achieveGoal(g.id)}
                  aria-label="Move back to active"
                  className="text-xs text-ink-faint transition-colors hover:text-ink"
                >
                  undo
                </button>
              </div>
            ))}
          </div>
        </Panel>
  )

  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) =>
        tab === 'won' ? (
          won.length > 0 ? (
            wonPanel
          ) : (
            <Panel>
              <Empty>No trophies yet. Finish something and mark it achieved.</Empty>
            </Panel>
          )
        ) : (
          chasingPanel
        )
      }
    </TabbedRoom>
  )
}
