import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Empty, Panel, PanelTitle } from '../ui/kit'
import { PhotoImg } from '../ui/PhotoImg'
import { QuickCapture } from '../ui/QuickCapture'
import { RitualCard } from '../ui/RitualCard'
import { Heatmap } from '../ui/Heatmap'
import { Webs } from '../ui/Webs'
import { FrostedDoor } from '../ui/FrostedDoor'
import { SearchOverlay } from '../ui/SearchOverlay'
import { useSearchHotkey } from '../ui/useSearchHotkey'
import { setRoomTab } from '../ui/useRoomTab'
import { Mirror } from './Mirror'
import { HALL_DOORS } from './registry'
import { useActivity } from '../store/activity'
import { useTodos } from '../store/todos'
import { usePlanning } from '../store/planning'
import { useGallery } from '../store/gallery'
import { useDreams } from '../store/dreams'
import { useSettings } from '../store/settings'
import { dueCards, useMedical } from '../store/medical'
import { isReminderDue, useUtility } from '../store/utility'
import { spiderSense, syncAppBadge } from '../lib/spidey'
import { daysBetween, fmtTimeAgo, monthKey, todayKey, weekKey } from '../lib/dates'

const greeting = () => {
  const h = new Date().getHours()
  if (h < 5) return 'Still up'
  if (h < 12) return 'Morning'
  if (h < 18) return 'Afternoon'
  return 'Evening'
}

export default function Hall() {
  const log = useActivity((s) => s.log)
  const todos = useTodos((s) => s.todos)
  const { plans, habits, toggleHabitDay } = usePlanning()
  const photos = useGallery((s) => s.photos)
  const goals = useDreams((s) => s.goals)
  const reminders = useUtility((s) => s.reminders)
  const cards = useMedical((s) => s.cards)
  const { ownerName, lastBackupAt } = useSettings()
  const navigate = useNavigate()

  const [searching, setSearching] = useState(false)
  const openSearch = useCallback(() => setSearching(true), [])
  useSearchHotkey(openSearch)

  const today = todayKey()

  const lastByRoom = useMemo(() => {
    const out: Record<string, { action: string; label: string; at: number }> = {}
    for (const e of log) if (!out[e.room]) out[e.room] = e
    return out
  }, [log])

  const openTodos = todos.filter((t) => t.day === today && !t.done)
  const dueReminders = reminders.filter((r) => isReminderDue(r, today))
  const dayPlans = plans.filter((p) => p.scope === 'day' && p.period === today && !p.done)
  const weekPlans = plans.filter((p) => p.scope === 'week' && p.period === weekKey() && !p.done)
  const monthPlans = plans.filter((p) => p.scope === 'month' && p.period === monthKey() && !p.done)
  const pendingHabits = habits.filter((h) => !h.archived && !h.checks[today])
  const pinned = photos.filter((p) => p.pinned)
  const cardsDue = dueCards(cards, today)

  // Read fresh on every render. The Hall already subscribes to every store
  // this touches, so it re-renders when they change — and the webs, the badge
  // and this list are computed from one call and can never disagree.
  const tingles = spiderSense()

  useEffect(() => {
    syncAppBadge(tingles.length)
  }, [tingles.length])

  const soonGoals = goals
    .filter((g) => !g.achieved && g.targetDate)
    .map((g) => ({ ...g, left: daysBetween(today, g.targetDate!) }))
    .filter((g) => g.left >= 0 && g.left <= 45)
    .sort((a, b) => a.left - b.left)
    .slice(0, 3)

  const nothingToday =
    openTodos.length === 0 &&
    dueReminders.length === 0 &&
    dayPlans.length === 0 &&
    pendingHabits.length === 0 &&
    cardsDue.length === 0

  const backupAgeDays = lastBackupAt
    ? Math.floor((Date.now() - lastBackupAt) / 86400000)
    : null
  const backupStale = log.length > 20 && (backupAgeDays === null || backupAgeDays >= 21)

  const jump = (room: string, path: string, tab?: string) => {
    if (tab) setRoomTab(room, tab)
    navigate(path)
  }

  return (
    <>
      <Webs alert={tingles.length > 0} />
      <div aria-hidden className="blueprint pointer-events-none fixed inset-0 z-0" />

      <div className="room-enter relative z-10 mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6">
        <header className="mb-5 text-center">
          <p className="text-sm text-ink-faint">
            {greeting()}
            {ownerName ? `, ${ownerName}` : ''}
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-wide text-candle sm:text-4xl">
            The House
          </h1>
          <p className="mt-1 text-xs text-ink-faint">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <button
            onClick={openSearch}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-xs text-ink-faint transition-colors hover:border-candle/50 hover:text-candle"
          >
            🔍 search every room
            <span className="hidden rounded border border-line px-1 py-px text-[10px] sm:inline">
              ⌘K
            </span>
          </button>
        </header>

        {/* Spider-sense — silent unless something is genuinely late. */}
        {tingles.length > 0 && (
          <div className="mb-5 rounded-2xl border border-[#e6283f]/35 bg-[#e6283f]/[0.06] p-3.5">
            <p className="sense-text mb-2 text-center text-sm font-medium text-[#ff6b7d]">
              🕷️ spider-sense tingling — {tingles.length} thing
              {tingles.length === 1 ? '' : 's'} need
              {tingles.length === 1 ? 's' : ''} you
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {tingles.map((t) => (
                <button
                  key={t.id}
                  onClick={() => jump(t.room, `/${t.room}`, t.tab)}
                  className="rounded-full border border-[#e6283f]/40 bg-night/40 px-3 py-1.5 text-xs text-ink transition-colors hover:border-[#e6283f] hover:text-[#ff6b7d]"
                >
                  {t.text}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mb-5">
          <QuickCapture />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {/* Doors */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {HALL_DOORS.map((r, i) => {
                const last = lastByRoom[r.id]

                if (r.door === 'frosted')
                  return (
                    <div key={r.id} className="door-swing" style={{ animationDelay: `${i * 45}ms` }}>
                      <FrostedDoor room={r} last={last} badge={cardsDue.length} />
                    </div>
                  )

                return (
                  <Link
                    key={r.id}
                    to={r.path}
                    className="door-swing group relative overflow-hidden rounded-2xl border border-line/70 bg-panel/60 p-4 transition-all duration-200 hover:-translate-y-0.5"
                    style={{ boxShadow: 'var(--shadow-door)', animationDelay: `${i * 45}ms` }}
                  >
                    <div
                      className="pointer-events-none absolute inset-x-0 -top-16 h-32 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                      style={{ background: r.accent }}
                    />
                    <div className="relative">
                      <span className="text-2xl">{r.icon}</span>
                      <h2
                        className="mt-2 font-[family-name:var(--font-display)] text-base leading-tight"
                        style={{ color: r.accent }}
                      >
                        {r.name}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-ink-faint">{r.tagline}</p>
                      <p className="mt-2.5 min-h-[28px] border-t border-line/40 pt-2 text-[11px] leading-snug text-ink-dim">
                        {last ? (
                          <>
                            {last.action} · <span className="text-ink-faint">{last.label}</span>
                            <br />
                            <span className="text-ink-faint">{fmtTimeAgo(last.at)}</span>
                          </>
                        ) : (
                          <span className="italic text-ink-faint">never opened</span>
                        )}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>

            {/* Momentum */}
            <Panel accent="#84c284">
              <PanelTitle accent="#84c284">Momentum</PanelTitle>
              <Heatmap />
            </Panel>

            {/* Vibe wall */}
            {pinned.length > 0 && (
              <Panel accent="#d97ba8">
                <PanelTitle accent="#d97ba8">On the wall</PanelTitle>
                <div className="flex gap-3 overflow-x-auto px-1 pb-1 pt-2">
                  {pinned.map((p, i) => (
                    <Link
                      key={p.id}
                      to="/gallery"
                      className="taped group relative shrink-0 overflow-hidden rounded-lg border border-line/60"
                      style={{ transform: `rotate(${(i % 2 === 0 ? -1 : 1) * (1 + (i % 3))}deg)` }}
                    >
                      <PhotoImg
                        id={p.id}
                        alt={p.caption || 'vibe'}
                        className="h-28 w-28 object-cover transition-transform duration-300 group-hover:scale-105 sm:h-32 sm:w-32"
                      />
                      {p.caption && (
                        <span className="absolute inset-x-0 bottom-0 truncate bg-night/80 px-2 py-1 text-[10px] text-ink-dim">
                          {p.caption}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </Panel>
            )}
          </div>

          {/* Right column: the ritual, what matters, the mirror */}
          <div className="space-y-5">
            <RitualCard />

            <Panel accent="#f0b866">
              <PanelTitle accent="#f0b866">What matters now</PanelTitle>

              {nothingToday ? (
                <Empty>
                  Nothing pressing today. Either you're on top of it, or the house needs feeding.
                </Empty>
              ) : (
                <div className="space-y-3.5">
                  {dueReminders.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-faint">
                        Due today
                      </p>
                      <ul className="space-y-1">
                        {dueReminders.map((r) => (
                          <li key={r.id}>
                            <Link
                              to="/utility"
                              className="flex items-center gap-2 text-sm text-ink hover:text-candle"
                            >
                              <span>
                                {r.kind === 'pill' ? '💊' : r.kind === 'subscription' ? '💳' : '🔔'}
                              </span>
                              {r.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {cardsDue.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-faint">
                        Flashcards
                      </p>
                      <button
                        onClick={() => jump('clinic', '/clinic', 'cards')}
                        className="text-sm text-ink hover:text-[#4bb3c4]"
                      >
                        🃏 {cardsDue.length} card{cardsDue.length === 1 ? '' : 's'} due — review now
                      </button>
                    </div>
                  )}

                  {pendingHabits.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-faint">
                        Habits left today
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {pendingHabits.map((h) => (
                          <button
                            key={h.id}
                            onClick={() => toggleHabitDay(h.id, today)}
                            className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs text-ink-dim transition-colors hover:border-candle/50 hover:text-candle"
                          >
                            {h.emoji} {h.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {openTodos.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-faint">
                        Tasks
                      </p>
                      <ul className="space-y-1">
                        {openTodos.slice(0, 6).map((t) => (
                          <li key={t.id}>
                            <Link to="/todo" className="text-sm text-ink hover:text-candle">
                              · {t.text}
                            </Link>
                          </li>
                        ))}
                        {openTodos.length > 6 && (
                          <li className="text-xs text-ink-faint">+{openTodos.length - 6} more</li>
                        )}
                      </ul>
                    </div>
                  )}

                  {dayPlans.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-faint">
                        Today's plan
                      </p>
                      <ul className="space-y-1">
                        {dayPlans.map((p) => (
                          <li key={p.id}>
                            <Link to="/planning" className="text-sm text-ink hover:text-candle">
                              · {p.text}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {(weekPlans.length > 0 || monthPlans.length > 0 || soonGoals.length > 0) && (
                <div className="mt-4 space-y-3 border-t border-line/50 pt-3.5">
                  {weekPlans.length > 0 && (
                    <div>
                      <p className="mb-1 text-[11px] uppercase tracking-wider text-ink-faint">
                        This week
                      </p>
                      <ul className="space-y-0.5">
                        {weekPlans.slice(0, 4).map((p) => (
                          <li key={p.id} className="text-sm text-ink-dim">
                            · {p.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {monthPlans.length > 0 && (
                    <div>
                      <p className="mb-1 text-[11px] uppercase tracking-wider text-ink-faint">
                        This month
                      </p>
                      <ul className="space-y-0.5">
                        {monthPlans.slice(0, 4).map((p) => (
                          <li key={p.id} className="text-sm text-ink-dim">
                            · {p.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {soonGoals.length > 0 && (
                    <div>
                      <p className="mb-1 text-[11px] uppercase tracking-wider text-ink-faint">
                        Coming up
                      </p>
                      <ul className="space-y-0.5">
                        {soonGoals.map((g) => (
                          <li key={g.id}>
                            <Link to="/dreams" className="text-sm text-ink-dim hover:text-candle">
                              🏆 {g.title}{' '}
                              <span className="tabular-nums text-ink-faint">— {g.left}d</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </Panel>

            <Mirror />

            {backupStale && (
              <Link
                to="/settings"
                className="block rounded-xl border border-line/70 bg-night/40 px-3.5 py-2.5 text-xs text-ink-dim transition-colors hover:border-candle/50 hover:text-candle"
              >
                🗝️{' '}
                {backupAgeDays === null
                  ? "You've never exported a backup. Everything here lives in this browser only."
                  : `Last backup was ${backupAgeDays} days ago. One tap, one file.`}
              </Link>
            )}

            <div className="text-center">
              <Link
                to="/settings"
                className="text-xs text-ink-faint transition-colors hover:text-candle"
              >
                🗝️ keys & backups
              </Link>
            </div>
          </div>
        </div>
      </div>

      {searching && <SearchOverlay onClose={() => setSearching(false)} />}
    </>
  )
}
