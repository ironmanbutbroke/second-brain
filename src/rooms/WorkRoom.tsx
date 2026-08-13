import { useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Bar, Button, Chip, DeleteButton, Empty, Input, Panel, PanelTitle, Select, Stat, Textarea } from '../ui/kit'
import { removeWithUndo } from '../store/undo'
import { roomById } from './registry'
import { useWork, type ProjectStatus } from '../store/work'
import { fmtTimeAgo, lastNDayKeys, dayKey } from '../lib/dates'

const room = roomById('work')

const STATUS_COLOR: Record<ProjectStatus, string> = {
  idea: '#8d8d8d',
  active: '#e0823f',
  paused: '#c9a961',
  done: '#84c284',
}
const STATUSES: ProjectStatus[] = ['idea', 'active', 'paused', 'done']

const TABS = [
  { id: 'projects', label: 'Projects', icon: '\u{1F528}' },
  { id: 'log', label: 'Log', icon: '\u{23F1}\uFE0F' },
]

export default function WorkRoom() {
  const w = useWork()
  const [name, setName] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [minutes, setMinutes] = useState('')
  const [note, setNote] = useState('')
  const [logProject, setLogProject] = useState('')

  const weekKeys = new Set(lastNDayKeys(7))
  const weekMinutes = w.sessions
    .filter((x) => weekKeys.has(dayKey(new Date(x.at))))
    .reduce((a, x) => a + x.minutes, 0)
  const activeCount = w.projects.filter((p) => p.status === 'active').length

  const projectsPanel = (
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Projects</PanelTitle>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim()) {
                w.addProject(name.trim())
                setName('')
              }
            }}
            placeholder="A project you're carrying…"
          />
          <Button
            variant="solid"
            accent={room.accent}
            onClick={() => {
              if (!name.trim()) return
              w.addProject(name.trim())
              setName('')
            }}
          >
            Add project
          </Button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="projects" value={w.projects.length} />
          <Stat label="active" value={activeCount} />
          <Stat label="min this week" value={weekMinutes} />
        </div>

        <ul className="mt-4 space-y-2">
          {w.projects.length === 0 && (
            <Empty>The workshop bench is clear. Add the first project you're building.</Empty>
          )}
          {w.projects.map((p) => {
            const isOpen = open === p.id
            return (
              <li key={p.id} className="rounded-xl border border-line/50 bg-night/40">
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <button
                    onClick={() => setOpen(isOpen ? null : p.id)}
                    className="flex flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: STATUS_COLOR[p.status] }}
                    />
                    <span className="flex-1 text-sm text-ink">{p.name}</span>
                    <span className="text-xs tabular-nums text-ink-dim">{p.progress}%</span>
                  </button>
                  <Chip accent={STATUS_COLOR[p.status]} active>
                    {p.status}
                  </Chip>
                  <button
                    onClick={() => setOpen(isOpen ? null : p.id)}
                    aria-label="Toggle details"
                    className="text-ink-faint"
                  >
                    {isOpen ? '▴' : '▾'}
                  </button>
                </div>
                <div className="px-3 pb-2">
                  <Bar pct={p.progress} accent={STATUS_COLOR[p.status]} />
                </div>

                {isOpen && (
                  <div className="space-y-3 border-t border-line/40 px-3 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={p.status}
                        onChange={(e) =>
                          w.updateProject(p.id, {
                            status: (e.target as HTMLSelectElement).value as ProjectStatus,
                          })
                        }
                        className="!min-h-[36px] !py-1.5 text-xs"
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </Select>
                      <label className="flex flex-1 items-center gap-2 text-xs text-ink-faint">
                        progress
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={p.progress}
                          onChange={(e) => w.updateProject(p.id, { progress: Number(e.target.value) })}
                          className="flex-1 accent-[var(--color-ember)]"
                        />
                        <span className="w-9 tabular-nums text-ink">{p.progress}%</span>
                      </label>
                    </div>
                    <Input
                      value={p.nextAction}
                      onChange={(e) => w.updateProject(p.id, { nextAction: e.target.value })}
                      placeholder="Next action — the very next physical step"
                      className="text-sm"
                    />
                    <Textarea
                      value={p.notes}
                      onChange={(e) => w.updateProject(p.id, { notes: e.target.value })}
                      placeholder="Notes, decisions, blockers…"
                      rows={3}
                      className="text-sm"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-ink-faint">
                        updated {fmtTimeAgo(p.updatedAt)}
                      </span>
                      <Button
                        variant="danger"
                        onClick={() =>
                          removeWithUndo(p.name, useWork, ['projects', 'sessions'], () =>
                            w.removeProject(p.id),
                          )
                        }
                      >
                        Delete project
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </Panel>
  )

  const logPanel = (
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Work log</PanelTitle>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            value={logProject}
            onChange={(e) => setLogProject((e.target as HTMLSelectElement).value)}
          >
            <option value="">— no project —</option>
            {w.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Input
            value={minutes}
            onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))}
            placeholder="minutes"
            inputMode="numeric"
            className="sm:w-32"
          />
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you do?" />
          <Button
            variant="solid"
            accent={room.accent}
            disabled={!minutes}
            onClick={() => {
              w.logWork(Number(minutes), note.trim(), logProject || undefined)
              setMinutes('')
              setNote('')
            }}
          >
            Log
          </Button>
        </div>

        <ul className="mt-4 space-y-1.5">
          {w.sessions.length === 0 && <Empty>No work logged yet.</Empty>}
          {w.sessions.slice(0, 10).map((x) => {
            const proj = w.projects.find((p) => p.id === x.projectId)
            return (
              <li
                key={x.id}
                className="group flex items-center gap-3 rounded-xl border border-line/40 bg-night/30 px-3 py-2 text-sm"
              >
                {proj && <Chip accent={room.accent}>{proj.name}</Chip>}
                <span className="flex-1 text-ink-dim">{x.note || '—'}</span>
                <span className="tabular-nums text-ink-dim">{x.minutes}m</span>
                <span className="text-xs text-ink-faint">{fmtTimeAgo(x.at)}</span>
                <DeleteButton
                  label="Delete entry"
                  onClick={() =>
                    removeWithUndo(x.note || `${x.minutes}m of work`, useWork, ['sessions'], () =>
                      w.removeWorkSession(x.id),
                    )
                  }
                />
              </li>
            )
          })}
        </ul>
      </Panel>
  )

  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (tab === 'log' ? logPanel : projectsPanel)}
    </TabbedRoom>
  )
}
