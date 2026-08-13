import { useMemo, useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Button, Chip, DeleteButton, Empty, Input, Panel, PanelTitle, Select, Stat } from '../ui/kit'
import { roomById } from './registry'
import { useTodos, type Priority } from '../store/todos'
import { removeWithUndo } from '../store/undo'
import { fmtDay, todayKey } from '../lib/dates'

const room = roomById('todo')

const TABS = [
  { id: 'today', label: 'Today', icon: '☀️' },
  { id: 'left', label: 'Left behind', icon: '🕸️' },
]

const PRIORITY_COLOR: Record<Priority, string> = {
  high: '#e07070',
  med: '#e0b45f',
  low: '#7fa8c9',
}

const TodayTab = () => {
  const { todos, addTodo, toggleTodo, removeTodo, clearDone } = useTodos()
  const [text, setText] = useState('')
  const [priority, setPriority] = useState<Priority>('med')
  const today = todayKey()

  const todayTodos = useMemo(
    () =>
      todos
        .filter((t) => t.day === today)
        .sort((a, b) => {
          if (a.done !== b.done) return a.done ? 1 : -1
          const order: Priority[] = ['high', 'med', 'low']
          return order.indexOf(a.priority) - order.indexOf(b.priority)
        }),
    [todos, today],
  )

  const doneCount = todayTodos.filter((t) => t.done).length

  const submit = () => {
    const v = text.trim()
    if (!v) return
    addTodo(v, priority)
    setText('')
  }

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>Today · {fmtDay(today)}</PanelTitle>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="What needs doing today?"
        />
        <div className="flex gap-2">
          <Select
            value={priority}
            onChange={(e) => setPriority((e.target as HTMLSelectElement).value as Priority)}
          >
            <option value="high">High</option>
            <option value="med">Medium</option>
            <option value="low">Low</option>
          </Select>
          <Button variant="solid" accent={room.accent} onClick={submit}>
            Add
          </Button>
        </div>
      </div>

      {todayTodos.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="tasks" value={todayTodos.length} />
          <Stat label="done" value={doneCount} />
          <Stat
            label="left"
            value={todayTodos.length - doneCount}
            hint={doneCount === todayTodos.length ? 'room is clear ✨' : undefined}
          />
        </div>
      )}

      <ul className="mt-4 space-y-1.5">
        {todayTodos.length === 0 && (
          <Empty>No tasks yet today. The room is quiet — write the first one above.</Empty>
        )}
        {todayTodos.map((t) => (
          <li
            key={t.id}
            className="flex items-center gap-3 rounded-xl border border-line/50 bg-night/40 px-3 py-2.5"
          >
            <button
              onClick={() => toggleTodo(t.id)}
              aria-label={t.done ? 'Mark not done' : 'Mark done'}
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-colors"
              style={{
                borderColor: t.done ? room.accent : PRIORITY_COLOR[t.priority],
                background: t.done ? room.accent : 'transparent',
              }}
            >
              {t.done && <span className="text-xs text-night">✓</span>}
            </button>
            <span className={`flex-1 text-sm ${t.done ? 'text-ink-faint line-through' : 'text-ink'}`}>
              {t.text}
            </span>
            {!t.done && (
              <span
                className="text-[10px] uppercase tracking-wider"
                style={{ color: PRIORITY_COLOR[t.priority] }}
              >
                {t.priority}
              </span>
            )}
            <DeleteButton
              label={`Delete ${t.text}`}
              onClick={() => removeWithUndo(t.text, useTodos, ['todos'], () => removeTodo(t.id))}
            />
          </li>
        ))}
      </ul>

      {doneCount > 0 && (
        <div className="mt-3">
          <Button
            variant="quiet"
            onClick={() =>
              removeWithUndo(`${doneCount} finished tasks`, useTodos, ['todos'], () =>
                clearDone(today),
              )
            }
          >
            Clear {doneCount} finished
          </Button>
        </div>
      )}
    </Panel>
  )
}

const LeftBehindTab = () => {
  const { todos, removeTodo, carryToToday } = useTodos()
  const today = todayKey()

  const leftovers = useMemo(
    () => todos.filter((t) => !t.done && t.day < today).sort((a, b) => b.day.localeCompare(a.day)),
    [todos, today],
  )

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>Left behind ({leftovers.length})</PanelTitle>
      <p className="mb-3 text-xs text-ink-faint">
        Unfinished from earlier days. Pull one into today or let it go.
      </p>
      <ul className="space-y-1.5">
        {leftovers.length === 0 && <Empty>Nothing left behind. Clean slate.</Empty>}
        {leftovers.map((t) => (
          <li
            key={t.id}
            className="flex items-center gap-3 rounded-xl border border-line/40 bg-night/30 px-3 py-2"
          >
            <span className="flex-1 text-sm text-ink-dim">{t.text}</span>
            <Chip>{fmtDay(t.day)}</Chip>
            <Button variant="quiet" onClick={() => carryToToday(t.id)}>
              → today
            </Button>
            <DeleteButton
              label={`Delete ${t.text}`}
              onClick={() => removeWithUndo(t.text, useTodos, ['todos'], () => removeTodo(t.id))}
            />
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export default function TodoRoom() {
  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (tab === 'left' ? <LeftBehindTab /> : <TodayTab />)}
    </TabbedRoom>
  )
}
