import { useMemo, useState } from 'react'
import { Button, Input, Panel, PanelTitle, Textarea } from './kit'
import { useRitual } from '../store/ritual'
import { useTodos } from '../store/todos'
import { usePlanning } from '../store/planning'
import { useActivity } from '../store/activity'
import { dayKey, todayKey } from '../lib/dates'
import { roomById } from '../rooms/registry'

const NONE: string[] = []

/**
 * The two minutes that hold the day together: pick three things in the
 * morning, close the books at night. Everything else in the house is storage;
 * this is the part with a heartbeat.
 */
export const RitualCard = () => {
  const day = todayKey()
  const ritual = useRitual((s) => s.days[day])
  const {
    setFocus,
    toggleFocusDone,
    completeMorning,
    setReflection,
    setTomorrowFirst,
    completeEvening,
  } = useRitual()

  const todos = useTodos((s) => s.todos)
  const habits = usePlanning((s) => s.habits)
  const toggleHabitDay = usePlanning((s) => s.toggleHabitDay)
  const log = useActivity((s) => s.log)

  const [draft, setDraft] = useState('')
  const hour = new Date().getHours()

  // shared constant, not a fresh [] each render — the focus list is a memo dep
  const focus = ritual?.focus ?? NONE
  const doneFocus = ritual?.doneFocus ?? NONE
  const morningDone = !!ritual?.morningDoneAt
  const eveningDone = !!ritual?.eveningDoneAt

  // Evening opens at 6pm, or as soon as the morning is set and all three done.
  const evening = hour >= 18 || (morningDone && focus.length > 0 && doneFocus.length >= focus.length)

  const suggestions = useMemo(
    () =>
      todos
        .filter((t) => !t.done && t.day <= day && !focus.includes(t.text))
        .slice(0, 5)
        .map((t) => t.text),
    [todos, day, focus],
  )

  const todayLog = useMemo(
    () => log.filter((e) => dayKey(new Date(e.at)) === day),
    [log, day],
  )

  const activeHabits = habits.filter((h) => !h.archived)

  const add = (text: string) => {
    const t = text.trim()
    if (!t || focus.includes(t) || focus.length >= 3) return
    setFocus([...focus, t])
    setDraft('')
  }

  /* ------------------------------------------------------------- evening */
  if (evening)
    return (
      <Panel accent="#8b93e8">
        <PanelTitle
          accent="#8b93e8"
          right={
            <span className="text-[11px] uppercase tracking-wider text-ink-faint">
              {eveningDone ? 'closed' : 'close the day'}
            </span>
          }
        >
          🌙 Evening
        </PanelTitle>

        {focus.length > 0 && (
          <div className="mb-3">
            <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-faint">
              Today's three — tick what really got done
            </p>
            <div className="space-y-1">
              {focus.map((f) => {
                const done = doneFocus.includes(f)
                return (
                  <button
                    key={f}
                    onClick={() => toggleFocusDone(f)}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-line/50 bg-night/30 px-3 py-2 text-left"
                  >
                    <span
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-md border text-[11px]"
                      style={{
                        borderColor: done ? '#8b93e8' : 'var(--color-line)',
                        background: done ? '#8b93e8' : 'transparent',
                        color: '#14100d',
                      }}
                    >
                      {done ? '✓' : ''}
                    </span>
                    <span className={`text-sm ${done ? 'text-ink-faint line-through' : 'text-ink'}`}>
                      {f}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {todayLog.length > 0 && (
          <details className="mb-3">
            <summary className="cursor-pointer text-[11px] uppercase tracking-wider text-ink-faint">
              What the house recorded today ({todayLog.length})
            </summary>
            <ul className="mt-2 space-y-0.5">
              {todayLog.slice(0, 12).map((e, i) => (
                <li key={i} className="text-xs text-ink-dim">
                  <span style={{ color: roomById(e.room).accent }}>·</span> {e.action} —{' '}
                  <span className="text-ink-faint">{e.label}</span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <Textarea
          value={ritual?.reflection ?? ''}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="One honest line about today…"
          rows={2}
          className="text-sm"
        />
        <Input
          value={ritual?.tomorrowFirst ?? ''}
          onChange={(e) => setTomorrowFirst(e.target.value)}
          placeholder="Tomorrow, the first thing I do is…"
          className="mt-2 text-sm"
        />

        {!eveningDone && (
          <Button variant="solid" accent="#8b93e8" className="mt-3 w-full" onClick={() => completeEvening()}>
            Close the day
          </Button>
        )}
        {eveningDone && (
          <p className="mt-3 text-center text-xs text-ink-faint">
            Day closed. {ritual?.tomorrowFirst ? `First thing tomorrow: ${ritual.tomorrowFirst}` : 'Sleep well.'}
          </p>
        )}
      </Panel>
    )

  /* ------------------------------------------------------------- morning */
  return (
    <Panel accent="#f0b866">
      <PanelTitle
        accent="#f0b866"
        right={
          <span className="text-[11px] uppercase tracking-wider text-ink-faint">
            {morningDone ? `${doneFocus.length}/${focus.length} done` : 'set the day'}
          </span>
        }
      >
        ☀️ Morning
      </PanelTitle>

      {focus.length === 0 && (
        <p className="mb-2 text-sm text-ink-dim">
          Three things. Not ten — three. What would make today count?
        </p>
      )}

      <div className="space-y-1">
        {focus.map((f) => {
          const done = doneFocus.includes(f)
          return (
            <div key={f} className="flex items-center gap-2">
              <button
                onClick={() => toggleFocusDone(f)}
                className="flex flex-1 items-center gap-2.5 rounded-xl border border-line/50 bg-night/30 px-3 py-2 text-left"
              >
                <span
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-md border text-[11px]"
                  style={{
                    borderColor: done ? '#f0b866' : 'var(--color-line)',
                    background: done ? '#f0b866' : 'transparent',
                    color: '#14100d',
                  }}
                >
                  {done ? '✓' : ''}
                </span>
                <span className={`text-sm ${done ? 'text-ink-faint line-through' : 'text-ink'}`}>
                  {f}
                </span>
              </button>
              <button
                onClick={() => setFocus(focus.filter((x) => x !== f))}
                aria-label={`Remove ${f}`}
                className="shrink-0 rounded-lg px-2 py-1 text-sm text-ink-faint/70 hover:text-red-400"
              >
                ✕
              </button>
            </div>
          )
        })}
      </div>

      {focus.length < 3 && (
        <>
          <div className="mt-2 flex gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add(draft)}
              placeholder={`Thing ${focus.length + 1} of 3`}
              className="text-sm"
            />
            <Button variant="ghost" accent="#f0b866" onClick={() => add(draft)} disabled={!draft.trim()}>
              Add
            </Button>
          </div>
          {suggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => add(s)}
                  className="max-w-full truncate rounded-full border border-line px-2.5 py-1 text-xs text-ink-dim transition-colors hover:border-candle/50 hover:text-candle"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {activeHabits.length > 0 && (
        <div className="mt-3 border-t border-line/50 pt-3">
          <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-faint">Habits</p>
          <div className="flex flex-wrap gap-1.5">
            {activeHabits.map((h) => {
              const done = !!h.checks[day]
              return (
                <button
                  key={h.id}
                  onClick={() => toggleHabitDay(h.id, day)}
                  className="rounded-full border px-2.5 py-1 text-xs transition-colors"
                  style={{
                    borderColor: done ? '#84c284' : 'var(--color-line)',
                    color: done ? '#84c284' : 'var(--color-ink-dim)',
                    background: done ? '#84c2841a' : 'transparent',
                  }}
                >
                  {done ? '✓' : h.emoji} {h.name}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {!morningDone && focus.length > 0 && (
        <Button variant="solid" accent="#f0b866" className="mt-3 w-full" onClick={() => completeMorning()}>
          Lock in the day
        </Button>
      )}
    </Panel>
  )
}
