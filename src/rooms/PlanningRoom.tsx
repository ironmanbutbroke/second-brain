import { useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Bar, Button, DeleteButton, Empty, Input, Panel, PanelTitle, Select } from '../ui/kit'
import { roomById } from './registry'
import { habitRate, habitStreak, usePlanning, type PlanScope } from '../store/planning'
import { removeWithUndo } from '../store/undo'
import { WEEKDAYS, lastNDayKeys, monthKey, todayKey, weekKey } from '../lib/dates'

const room = roomById('planning')

const TABS = [
  { id: 'plans', label: 'Plans', icon: '🗒️' },
  { id: 'habits', label: 'Habits', icon: '🔥' },
]

const SCOPES: { id: PlanScope; label: string; period: () => string }[] = [
  { id: 'day', label: 'Today', period: todayKey },
  { id: 'week', label: 'This week', period: weekKey },
  { id: 'month', label: 'This month', period: monthKey },
]

const PlansTab = () => {
  const { plans, addPlan, togglePlan, removePlan } = usePlanning()
  const [scope, setScope] = useState<PlanScope>('day')
  const [text, setText] = useState('')

  const current = SCOPES.find((s) => s.id === scope)!
  const period = current.period()
  const visible = plans.filter((p) => p.scope === scope && p.period === period)

  const submit = () => {
    const v = text.trim()
    if (!v) return
    addPlan(scope, period, v)
    setText('')
  }

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>The Plan</PanelTitle>

      <div className="mb-3 flex gap-2">
        {SCOPES.map((s) => (
          <button
            key={s.id}
            onClick={() => setScope(s.id)}
            className="flex-1 rounded-xl border px-3 py-2 text-sm transition-colors"
            style={{
              borderColor: scope === s.id ? room.accent : 'var(--color-line)',
              color: scope === s.id ? room.accent : 'var(--color-ink-dim)',
              background: scope === s.id ? `${room.accent}12` : 'transparent',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder={`What matters ${current.label.toLowerCase()}?`}
        />
        <Button variant="solid" accent={room.accent} onClick={submit}>
          Add
        </Button>
      </div>

      <ul className="mt-4 space-y-1.5">
        {visible.length === 0 && (
          <Empty>
            Nothing planned for {current.label.toLowerCase()}. Name one thing that would make it
            count.
          </Empty>
        )}
        {visible.map((p) => (
          <li
            key={p.id}
            className="flex items-center gap-3 rounded-xl border border-line/50 bg-night/40 px-3 py-2.5"
          >
            <button
              onClick={() => togglePlan(p.id)}
              aria-label={p.done ? 'Mark not done' : 'Mark done'}
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-colors"
              style={{ borderColor: room.accent, background: p.done ? room.accent : 'transparent' }}
            >
              {p.done && <span className="text-xs text-night">✓</span>}
            </button>
            <span className={`flex-1 text-sm ${p.done ? 'text-ink-faint line-through' : 'text-ink'}`}>
              {p.text}
            </span>
            <DeleteButton
              label={`Delete ${p.text}`}
              onClick={() => removeWithUndo(p.text, usePlanning, ['plans'], () => removePlan(p.id))}
            />
          </li>
        ))}
      </ul>
    </Panel>
  )
}

const HabitsTab = () => {
  const { habits, addHabit, toggleHabitDay, removeHabit } = usePlanning()
  const [habitName, setHabitName] = useState('')
  const [habitEmoji, setHabitEmoji] = useState('🔥')
  const [habitTarget, setHabitTarget] = useState(7)

  const days = lastNDayKeys(7)
  const activeHabits = habits.filter((h) => !h.archived)

  const submitHabit = () => {
    const v = habitName.trim()
    if (!v) return
    addHabit(v, habitEmoji || '🔥', habitTarget)
    setHabitName('')
  }

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>Habits</PanelTitle>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={habitEmoji}
          onChange={(e) => setHabitEmoji(e.target.value.slice(0, 2))}
          className="text-center sm:w-16"
          aria-label="Habit emoji"
        />
        <Input
          value={habitName}
          onChange={(e) => setHabitName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitHabit()}
          placeholder="A habit to build (read, gym, no phone in bed…)"
        />
        <div className="flex gap-2">
          <Select
            value={String(habitTarget)}
            onChange={(e) => setHabitTarget(Number((e.target as HTMLSelectElement).value))}
            aria-label="Times per week"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}×/week
              </option>
            ))}
          </Select>
          <Button variant="solid" accent={room.accent} onClick={submitHabit}>
            Add
          </Button>
        </div>
      </div>

      {activeHabits.length === 0 ? (
        <Empty>No habits yet. Start with one small thing you can do most days.</Empty>
      ) : (
        <div className="mt-4 -mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[520px] border-separate border-spacing-y-1.5">
            <thead>
              <tr>
                <th className="w-full" />
                {days.map((d) => (
                  <th key={d} className="px-1 pb-1 text-[10px] font-normal uppercase text-ink-faint">
                    {WEEKDAYS[new Date(`${d}T00:00:00`).getDay()][0]}
                  </th>
                ))}
                <th className="pb-1 pl-2 text-[10px] font-normal uppercase text-ink-faint">🔥</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {activeHabits.map((h) => {
                const rate = habitRate(h)
                return (
                  <tr key={h.id}>
                    <td className="rounded-l-xl border-y border-l border-line/50 bg-night/40 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span>{h.emoji}</span>
                        <span className="text-sm text-ink">{h.name}</span>
                        <span className="text-[10px] text-ink-faint">{h.targetPerWeek}×/wk</span>
                      </div>
                      <div className="mt-1.5 max-w-[220px]">
                        <Bar pct={rate * 100} accent={room.accent} />
                      </div>
                    </td>
                    {days.map((d) => (
                      <td key={d} className="border-y border-line/50 bg-night/40 px-1 py-2 text-center">
                        <button
                          onClick={() => toggleHabitDay(h.id, d)}
                          aria-label={`${h.name} on ${d}`}
                          className="h-8 w-8 rounded-md border transition-all active:scale-90"
                          style={{
                            borderColor: h.checks[d] ? room.accent : 'var(--color-line)',
                            background: h.checks[d] ? room.accent : 'transparent',
                            opacity: d === todayKey() ? 1 : 0.75,
                          }}
                        />
                      </td>
                    ))}
                    <td className="border-y border-line/50 bg-night/40 pl-2 pr-1 text-center text-sm tabular-nums text-candle">
                      {habitStreak(h)}
                    </td>
                    <td className="rounded-r-xl border-y border-r border-line/50 bg-night/40 pr-2">
                      <DeleteButton
                        label={`Delete ${h.name}`}
                        onClick={() =>
                          removeWithUndo(h.name, usePlanning, ['habits'], () => removeHabit(h.id))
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

export default function PlanningRoom() {
  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (tab === 'habits' ? <HabitsTab /> : <PlansTab />)}
    </TabbedRoom>
  )
}
