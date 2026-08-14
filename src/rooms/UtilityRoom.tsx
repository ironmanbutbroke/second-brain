import { useMemo, useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Button, Chip, DeleteButton, Empty, Input, Panel, PanelTitle, Select, Stat } from '../ui/kit'
import { roomById } from './registry'
import {
  isReminderDue,
  monthTotals,
  monthlySubscriptionCost,
  useUtility,
  type MoneyKind,
  type Recurrence,
  type ReminderKind,
} from '../store/utility'
import { removeWithUndo } from '../store/undo'
import { fmtDay, monthKey, todayKey } from '../lib/dates'
import { CURRENCIES, currencyBySymbol, fmtMoney } from '../lib/money'
import { BarChart } from '../ui/BarChart'

const room = roomById('utility')

const TABS = [
  { id: 'reminders', label: 'Reminders', icon: '🔔' },
  { id: 'money', label: 'Money', icon: '💰' },
]

const KIND_ICON: Record<ReminderKind, string> = { pill: '💊', subscription: '💳', other: '🔔' }

const RemindersTab = () => {
  const u = useUtility()
  const today = todayKey()

  const [kind, setKind] = useState<ReminderKind>('pill')
  const [label, setLabel] = useState('')
  const [recurrence, setRecurrence] = useState<Recurrence>('daily')
  const [dayOfMonth, setDayOfMonth] = useState('1')
  const [date, setDate] = useState(today)
  const [time, setTime] = useState('08:00')
  const [amount, setAmount] = useState('')

  const due = u.reminders.filter((r) => isReminderDue(r, today))
  const cur = u.currency

  const addReminder = () => {
    if (!label.trim()) return
    u.addReminder({
      kind,
      label: label.trim(),
      recurrence,
      dayOfMonth: recurrence === 'monthly' ? Number(dayOfMonth) : undefined,
      date: recurrence === 'once' ? date : undefined,
      time: recurrence === 'daily' ? time : undefined,
      amount: kind === 'subscription' && amount ? Number(amount) : undefined,
    })
    setLabel('')
    setAmount('')
  }

  return (
    <Panel accent={room.accent}>
      <PanelTitle
        accent={room.accent}
        right={due.length > 0 ? <Chip accent="#e0b45f" active>{due.length} due today</Chip> : undefined}
      >
        Reminders
      </PanelTitle>

      <div className="grid gap-2 sm:grid-cols-[auto_1fr_auto]">
        <Select
          value={kind}
          onChange={(e) => {
            const k = (e.target as HTMLSelectElement).value as ReminderKind
            setKind(k)
            if (k === 'subscription') setRecurrence('monthly')
            if (k === 'pill') setRecurrence('daily')
          }}
        >
          <option value="pill">💊 Pill</option>
          <option value="subscription">💳 Subscription</option>
          <option value="other">🔔 Other</option>
        </Select>
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={kind === 'subscription' ? 'Netflix, gym membership…' : 'Vitamin D, meds…'}
        />
        <Select
          value={recurrence}
          onChange={(e) => setRecurrence((e.target as HTMLSelectElement).value as Recurrence)}
        >
          <option value="daily">Every day</option>
          <option value="monthly">Monthly</option>
          <option value="once">Once</option>
        </Select>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {recurrence === 'daily' && (
          <Input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="sm:w-36"
            aria-label="Time of day"
          />
        )}
        {recurrence === 'monthly' && (
          <Select
            value={dayOfMonth}
            onChange={(e) => setDayOfMonth((e.target as HTMLSelectElement).value)}
            aria-label="Day of month"
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                day {d}
              </option>
            ))}
          </Select>
        )}
        {recurrence === 'once' && (
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="sm:w-44"
            aria-label="Date"
          />
        )}
        {kind === 'subscription' && (
          <Input
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder={`${currencyBySymbol(cur).code} per month`}
            inputMode="decimal"
            className="sm:w-40"
          />
        )}
        <Button variant="solid" accent={room.accent} onClick={addReminder}>
          Add reminder
        </Button>
      </div>

      <ul className="mt-4 space-y-1.5">
        {u.reminders.length === 0 && (
          <Empty>Nothing to remember yet. Add your pills, your subscriptions, the small stuff.</Empty>
        )}
        {u.reminders.map((r) => {
          const isDue = isReminderDue(r, today)
          const handled = !!r.doneOn[today]
          return (
            <li
              key={r.id}
              className="flex items-center gap-3 rounded-xl border px-3 py-2.5"
              style={{
                borderColor: isDue ? '#e0b45f55' : 'var(--color-line)',
                background: isDue ? '#e0b45f0a' : 'rgba(20,16,13,0.4)',
              }}
            >
              <button
                onClick={() => u.markReminderDone(r.id)}
                aria-label={handled ? 'Mark not handled' : 'Mark handled'}
                className="grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-colors"
                style={{
                  borderColor: handled ? room.accent : 'var(--color-line)',
                  background: handled ? room.accent : 'transparent',
                }}
              >
                {handled && <span className="text-xs text-night">✓</span>}
              </button>
              <span>{KIND_ICON[r.kind]}</span>
              <span className={`flex-1 text-sm ${handled ? 'text-ink-faint line-through' : 'text-ink'}`}>
                {r.label}
              </span>
              {r.amount !== undefined && (
                <span className="text-xs tabular-nums text-ink-dim">
                  {fmtMoney(r.amount, cur)}/mo
                </span>
              )}
              <span className="hidden text-[11px] text-ink-faint sm:inline">
                {r.recurrence === 'daily'
                  ? (r.time ?? 'daily')
                  : r.recurrence === 'monthly'
                    ? `day ${r.dayOfMonth}`
                    : r.date
                      ? fmtDay(r.date)
                      : 'once'}
              </span>
              <DeleteButton
                label={`Delete ${r.label}`}
                onClick={() =>
                  removeWithUndo(r.label, useUtility, ['reminders'], () => u.removeReminder(r.id))
                }
              />
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

const MoneyTab = () => {
  const u = useUtility()
  const [mKind, setMKind] = useState<MoneyKind>('expense')
  const [mAmount, setMAmount] = useState('')
  const [mCategory, setMCategory] = useState('')
  const [mNote, setMNote] = useState('')

  const totals = useMemo(() => monthTotals(u.money), [u.money])
  const subsCost = monthlySubscriptionCost(u.reminders)
  const cur = u.currency

  // Six months of in vs out, side by side — a net number alone hides which
  // half moved.
  const months = useMemo(() => {
    const out: { key: string; label: string }[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      out.push({
        key: monthKey(d),
        label: d.toLocaleDateString(undefined, { month: 'short' }),
      })
    }
    return out.map((m) => {
      const inM = u.money.filter((e) => e.day.startsWith(m.key))
      return {
        ...m,
        income: inM.filter((e) => e.kind === 'income').reduce((a, e) => a + e.amount, 0),
        expense: inM.filter((e) => e.kind === 'expense').reduce((a, e) => a + e.amount, 0),
      }
    })
  }, [u.money])

  const byCategory = useMemo(() => {
    const mk = monthKey()
    const map = new Map<string, number>()
    for (const e of u.money) {
      if (e.kind !== 'expense' || !e.day.startsWith(mk)) continue
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [u.money])

  return (
    <Panel accent={room.accent}>
      <PanelTitle
        accent={room.accent}
        right={
          <Select
            value={cur}
            onChange={(e) => u.setCurrency((e.target as HTMLSelectElement).value)}
            className="!min-h-[32px] !py-1 text-xs"
            aria-label="Currency"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.symbol}>
                {c.symbol} {c.code}
              </option>
            ))}
          </Select>
        }
      >
        Money
      </PanelTitle>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="in this month" value={fmtMoney(totals.income, cur, { compact: true })} />
        <Stat label="out this month" value={fmtMoney(totals.expense, cur, { compact: true })} />
        <Stat
          label="net"
          value={
            <span style={{ color: totals.net >= 0 ? '#84c284' : '#e07070' }}>
              {totals.net >= 0 ? '+' : ''}
              {fmtMoney(totals.net, cur, { compact: true })}
            </span>
          }
        />
        <Stat label="subscriptions" value={fmtMoney(subsCost, cur, { compact: true })} hint="per month" />
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr_1fr_auto]">
        <Select value={mKind} onChange={(e) => setMKind((e.target as HTMLSelectElement).value as MoneyKind)}>
          <option value="expense">− Spent</option>
          <option value="income">+ Earned</option>
        </Select>
        <Input
          value={mAmount}
          onChange={(e) => setMAmount(e.target.value.replace(/[^\d.]/g, ''))}
          placeholder="amount"
          inputMode="decimal"
        />
        <Input
          value={mCategory}
          onChange={(e) => setMCategory(e.target.value)}
          placeholder="category (food, transport…)"
        />
        <Button
          variant="solid"
          accent={room.accent}
          disabled={!mAmount}
          onClick={() => {
            u.addMoney(mKind, Number(mAmount), mCategory.trim() || 'uncategorized', mNote.trim())
            setMAmount('')
            setMNote('')
          }}
        >
          Log
        </Button>
      </div>
      <Input
        value={mNote}
        onChange={(e) => setMNote(e.target.value)}
        placeholder="note (optional)"
        className="mt-2 text-sm"
      />

      {u.money.length > 0 && (
        <div className="mt-4 rounded-xl border border-line/50 bg-night/30 p-3">
          <div className="mb-2 flex items-baseline justify-between">
            <p className="text-[11px] uppercase tracking-wider text-ink-faint">In vs out</p>
            <p className="text-[10px] text-ink-faint">
              <span style={{ color: '#84c284' }}>■</span> in{' '}
              <span style={{ color: '#e07070' }}>■</span> out
            </p>
          </div>
          <BarChart
            bars={months.flatMap((m) => [
              { label: m.label, value: m.income, color: '#84c284' },
              { label: '', value: m.expense, color: '#e07070' },
            ])}
            accent={room.accent}
            unit={currencyBySymbol(cur).code}
          />
        </div>
      )}

      {byCategory.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs uppercase tracking-wider text-ink-faint">This month by category</p>
          <div className="space-y-1.5">
            {byCategory.map(([cat, amt]) => (
              <div key={cat} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-xs text-ink-dim">{cat}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-night/70">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(amt / byCategory[0][1]) * 100}%`, background: room.accent }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right text-xs tabular-nums text-ink">
                  {fmtMoney(amt, cur, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ul className="mt-4 space-y-1.5">
        {u.money.length === 0 && <Empty>No money entries yet.</Empty>}
        {u.money.slice(0, 20).map((e) => (
          <li
            key={e.id}
            className="flex items-center gap-3 rounded-xl border border-line/40 bg-night/30 px-3 py-2 text-sm"
          >
            <span
              className="tabular-nums"
              style={{ color: e.kind === 'income' ? '#84c284' : '#e07070' }}
            >
              {e.kind === 'income' ? '+' : '−'}
              {fmtMoney(e.amount, cur)}
            </span>
            <Chip accent={room.accent}>{e.category}</Chip>
            <span className="flex-1 truncate text-ink-faint">{e.note}</span>
            <span className="hidden text-xs text-ink-faint sm:inline">{fmtDay(e.day)}</span>
            <DeleteButton
              label={`Delete ${e.category} entry`}
              onClick={() =>
                removeWithUndo(
                  `${e.kind === 'income' ? '+' : '−'}${fmtMoney(e.amount, cur)} ${e.category}`,
                  useUtility,
                  ['money'],
                  () => u.removeMoney(e.id),
                )
              }
            />
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export default function UtilityRoom() {
  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (tab === 'money' ? <MoneyTab /> : <RemindersTab />)}
    </TabbedRoom>
  )
}
