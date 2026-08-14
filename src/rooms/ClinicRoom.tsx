import { useMemo, useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import {
  Button,
  Chip,
  DeleteButton,
  Empty,
  Input,
  Panel,
  PanelTitle,
  Select,
  Stat,
  Textarea,
} from '../ui/kit'
import { roomById } from './registry'
import {
  BOX_INTERVALS,
  MAX_BOX,
  decksOf,
  dueCards,
  useMedical,
  type CaseFile,
  type RefKind,
} from '../store/medical'
import { removeWithUndo } from '../store/undo'
import { fmtTimeAgo, todayKey } from '../lib/dates'

const room = roomById('clinic')

const TABS = [
  { id: 'cases', label: 'Case Files', icon: '🧾' },
  { id: 'cards', label: 'Flashcards', icon: '🃏' },
  { id: 'refs', label: 'Drugs', icon: '💊' },
]

/* ------------------------------------------------------------- Case files */

const CaseCard = ({ c }: { c: CaseFile }) => {
  const m = useMedical()
  const [open, setOpen] = useState(!c.closed)
  const [diff, setDiff] = useState('')
  const [finding, setFinding] = useState('')
  const [test, setTest] = useState('')

  const ruledOut = c.differentials.filter((d) => d.verdict === false).length
  const live = c.differentials.filter((d) => d.verdict !== false)

  if (c.closed && !open) {
    return (
      <li className="flex items-center gap-3 rounded-xl border border-line/50 bg-night/30 px-3 py-2.5">
        <span className="text-sm">🗂️</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-ink-dim">{c.complaint}</p>
          {c.diagnosis && (
            <p className="truncate text-xs" style={{ color: room.accent }}>
              → {c.diagnosis}
            </p>
          )}
        </div>
        <button onClick={() => setOpen(true)} className="text-xs text-ink-faint hover:text-ink">
          re-open
        </button>
        <DeleteButton
          label={`Delete ${c.complaint}`}
          onClick={() => removeWithUndo(c.complaint, useMedical, ['cases'], () => m.removeCase(c.id))}
        />
      </li>
    )
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-line/60 bg-night/40">
      <div className="flex items-start gap-3 border-b border-line/40 p-3">
        <div className="min-w-0 flex-1">
          <Input
            value={c.complaint}
            onChange={(e) => m.updateCase(c.id, { complaint: e.target.value })}
            placeholder="Presenting complaint"
            className="!min-h-0 !border-0 !bg-transparent !px-0 !py-0 text-sm font-medium"
          />
          <Input
            value={c.oneLiner ?? ''}
            onChange={(e) => m.updateCase(c.id, { oneLiner: e.target.value })}
            placeholder="34F, 3 days of pleuritic chest pain…"
            className="mt-1 !min-h-0 !border-0 !bg-transparent !px-0 !py-0 text-xs text-ink-faint"
          />
        </div>
        {c.closed && <Chip accent="#84c284" active>closed</Chip>}
        <DeleteButton
          label={`Delete ${c.complaint}`}
          onClick={() => removeWithUndo(c.complaint, useMedical, ['cases'], () => m.removeCase(c.id))}
        />
      </div>

      <div className="space-y-3 p-3">
        {/* findings */}
        <div>
          <p className="mb-1.5 text-[10px] uppercase tracking-wider text-ink-faint">Findings</p>
          <div className="flex flex-wrap gap-1.5">
            {c.findings.map((f, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-full border border-line/60 py-0.5 pl-2.5 pr-1 text-xs text-ink-dim"
              >
                {f}
                <button
                  onClick={() => m.updateCase(c.id, { findings: c.findings.filter((_, j) => j !== i) })}
                  aria-label={`Remove ${f}`}
                  className="px-0.5 text-ink-faint hover:text-red-400"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
          <Input
            value={finding}
            onChange={(e) => setFinding(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && finding.trim()) {
                m.updateCase(c.id, { findings: [...c.findings, finding.trim()] })
                setFinding('')
              }
            }}
            placeholder="Add a finding…"
            className="mt-2 !py-1.5 text-xs"
          />
        </div>

        {/* the differential — the whole point */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <p className="text-[10px] uppercase tracking-wider text-ink-faint">
              Differential · ranked
            </p>
            {c.differentials.length > 0 && (
              <span className="text-[10px] text-ink-faint">
                {ruledOut} ruled out · {live.length} live
              </span>
            )}
          </div>

          <ol className="space-y-1.5">
            {c.differentials.map((d, i) => (
              <li
                key={d.id}
                className="rounded-xl border px-2.5 py-2"
                style={{
                  borderColor:
                    d.verdict === true ? '#84c28455' : d.verdict === false ? 'var(--color-line)' : `${room.accent}44`,
                  background: d.verdict === false ? 'transparent' : 'rgba(20,16,13,0.5)',
                  opacity: d.verdict === false ? 0.5 : 1,
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="w-4 shrink-0 text-center text-[11px] tabular-nums text-ink-faint">
                    {i + 1}
                  </span>
                  <span
                    className={`flex-1 text-sm ${d.verdict === false ? 'text-ink-faint line-through' : 'text-ink'}`}
                  >
                    {d.name}
                  </span>

                  <button
                    onClick={() => m.setVerdict(c.id, d.id, d.verdict === true ? null : true)}
                    aria-label={`Rule in ${d.name}`}
                    className="rounded-lg px-2 py-1 text-xs"
                    style={{
                      color: d.verdict === true ? '#84c284' : 'var(--color-ink-faint)',
                      background: d.verdict === true ? '#84c28418' : 'transparent',
                    }}
                  >
                    ✓ in
                  </button>
                  <button
                    onClick={() => m.setVerdict(c.id, d.id, d.verdict === false ? null : false)}
                    aria-label={`Rule out ${d.name}`}
                    className="rounded-lg px-2 py-1 text-xs"
                    style={{
                      color: d.verdict === false ? '#e07070' : 'var(--color-ink-faint)',
                      background: d.verdict === false ? '#e0707018' : 'transparent',
                    }}
                  >
                    ✕ out
                  </button>
                  <button
                    onClick={() => m.moveDifferential(c.id, d.id, -1)}
                    aria-label="Move up"
                    className="px-1 text-xs text-ink-faint hover:text-ink"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => m.moveDifferential(c.id, d.id, 1)}
                    aria-label="Move down"
                    className="px-1 text-xs text-ink-faint hover:text-ink"
                  >
                    ↓
                  </button>
                  <DeleteButton
                    label={`Remove ${d.name}`}
                    onClick={() => m.removeDifferential(c.id, d.id)}
                  />
                </div>
                {d.verdict !== null && (
                  <Input
                    value={d.reasoning ?? ''}
                    onChange={(e) => m.setReasoning(c.id, d.id, e.target.value)}
                    placeholder={d.verdict ? 'What makes this it?' : 'What rules it out?'}
                    className="mt-1.5 !py-1 text-[11px]"
                  />
                )}
              </li>
            ))}
          </ol>

          <Input
            value={diff}
            onChange={(e) => setDiff(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && diff.trim()) {
                m.addDifferential(c.id, diff.trim())
                setDiff('')
              }
            }}
            placeholder="Add a differential…"
            className="mt-2 !py-1.5 text-xs"
          />
        </div>

        {/* tests */}
        <div>
          <p className="mb-1.5 text-[10px] uppercase tracking-wider text-ink-faint">Tests ordered</p>
          <div className="flex flex-wrap gap-1.5">
            {c.tests.map((t, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-full border py-0.5 pl-2.5 pr-1 text-xs"
                style={{ borderColor: `${room.accent}55`, color: room.accent }}
              >
                {t}
                <button
                  onClick={() => m.updateCase(c.id, { tests: c.tests.filter((_, j) => j !== i) })}
                  aria-label={`Remove ${t}`}
                  className="px-0.5 hover:text-red-400"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
          <Input
            value={test}
            onChange={(e) => setTest(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && test.trim()) {
                m.updateCase(c.id, { tests: [...c.tests, test.trim()] })
                setTest('')
              }
            }}
            placeholder="Add a test…"
            className="mt-2 !py-1.5 text-xs"
          />
        </div>

        <Input
          value={c.diagnosis ?? ''}
          onChange={(e) => m.updateCase(c.id, { diagnosis: e.target.value })}
          placeholder="Final diagnosis"
          className="text-sm"
        />
        <Textarea
          value={c.lesson ?? ''}
          onChange={(e) => m.updateCase(c.id, { lesson: e.target.value })}
          placeholder="What would you do differently?"
          rows={2}
          className="text-xs"
        />

        <div className="flex items-center justify-between">
          <span className="text-[11px] text-ink-faint">opened {fmtTimeAgo(c.createdAt)}</span>
          <Button
            variant={c.closed ? 'quiet' : 'solid'}
            accent={room.accent}
            onClick={() => {
              m.closeCase(c.id)
              setOpen(c.closed)
            }}
          >
            {c.closed ? '↩ re-open case' : '✓ Close case'}
          </Button>
        </div>
      </div>
    </li>
  )
}

const CasesTab = () => {
  const m = useMedical()
  const [complaint, setComplaint] = useState('')

  const openCases = m.cases.filter((c) => !c.closed)
  const closed = m.cases.filter((c) => c.closed)

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>The whiteboard</PanelTitle>
      <p className="mb-3 text-xs text-ink-faint">
        Work the differential. Rank them, then rule each in or out and say why — that's the part
        that actually trains the reasoning.
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={complaint}
          onChange={(e) => setComplaint(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && complaint.trim()) {
              m.addCase(complaint.trim())
              setComplaint('')
            }
          }}
          placeholder="Presenting complaint — chest pain, syncope, jaundice…"
        />
        <Button
          variant="solid"
          accent={room.accent}
          onClick={() => {
            if (!complaint.trim()) return
            m.addCase(complaint.trim())
            setComplaint('')
          }}
        >
          New case
        </Button>
      </div>

      {m.cases.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="open" value={openCases.length} />
          <Stat label="closed" value={closed.length} />
          <Stat
            label="differentials"
            value={m.cases.reduce((a, c) => a + c.differentials.length, 0)}
          />
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {m.cases.length === 0 && (
          <Empty>No cases yet. Write down the next one you see and work it properly.</Empty>
        )}
        {openCases.map((c) => (
          <CaseCard key={c.id} c={c} />
        ))}
        {closed.map((c) => (
          <CaseCard key={c.id} c={c} />
        ))}
      </ul>
    </Panel>
  )
}

/* ------------------------------------------------------------- Flashcards */

const CardsTab = () => {
  const m = useMedical()
  const [deck, setDeck] = useState('')
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [reviewing, setReviewing] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [deckFilter, setDeckFilter] = useState<string | null>(null)

  const decks = decksOf(m.cards)
  const due = useMemo(
    () => dueCards(m.cards).filter((c) => !deckFilter || c.deck === deckFilter),
    [m.cards, deckFilter],
  )

  const current = reviewing ? m.cards.find((c) => c.id === reviewing) : null

  const startReview = () => {
    if (due.length === 0) return
    setReviewing(due[0].id)
    setRevealed(false)
  }

  const answer = (got: boolean) => {
    if (!current) return
    m.reviewCard(current.id, got)
    const rest = due.filter((c) => c.id !== current.id)
    setRevealed(false)
    setReviewing(rest.length ? rest[0].id : null)
  }

  const add = () => {
    if (!deck.trim() || !front.trim() || !back.trim()) return
    m.addCard(deck.trim(), front.trim(), back.trim())
    setFront('')
    setBack('')
  }

  if (current) {
    return (
      <Panel accent={room.accent}>
        <PanelTitle
          accent={room.accent}
          right={
            <button
              onClick={() => setReviewing(null)}
              className="text-xs text-ink-faint hover:text-ink"
            >
              end session
            </button>
          }
        >
          {current.deck} · box {current.box}/{MAX_BOX}
        </PanelTitle>

        <div className="rounded-2xl border border-line bg-night/50 p-6 text-center">
          <p className="text-lg leading-snug text-ink">{current.front}</p>

          {revealed ? (
            <>
              <div className="my-4 h-px bg-line" />
              <p className="text-base leading-relaxed" style={{ color: room.accent }}>
                {current.back}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Button variant="ghost" accent="#e07070" onClick={() => answer(false)}>
                  ✕ Missed it
                </Button>
                <Button variant="solid" accent="#84c284" onClick={() => answer(true)}>
                  ✓ Got it
                </Button>
              </div>
              <p className="mt-3 text-[11px] text-ink-faint">
                Got it → back in {BOX_INTERVALS[Math.min(MAX_BOX, current.box + 1) - 1]} days ·
                missed → tomorrow
              </p>
            </>
          ) : (
            <Button variant="solid" accent={room.accent} className="mt-5" onClick={() => setRevealed(true)}>
              Reveal
            </Button>
          )}
        </div>

        <p className="mt-3 text-center text-xs text-ink-faint">{due.length} left in this session</p>
      </Panel>
    )
  }

  return (
    <>
      <Panel accent={room.accent}>
        <PanelTitle
          accent={room.accent}
          right={
            due.length > 0 ? (
              <Button variant="solid" accent={room.accent} onClick={startReview}>
                Review {due.length}
              </Button>
            ) : undefined
          }
        >
          Spaced repetition
        </PanelTitle>

        {m.cards.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            <Stat label="due today" value={due.length} />
            <Stat label="cards" value={m.cards.length} />
            <Stat
              label="mastered"
              value={m.cards.filter((c) => c.box >= MAX_BOX).length}
              hint={`box ${MAX_BOX}`}
            />
          </div>
        )}

        {decks.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Chip onClick={() => setDeckFilter(null)} active={deckFilter === null} accent={room.accent}>
              all decks
            </Chip>
            {decks.map((d) => (
              <Chip key={d} onClick={() => setDeckFilter(d)} active={deckFilter === d} accent={room.accent}>
                {d} · {dueCards(m.cards).filter((c) => c.deck === d).length}
              </Chip>
            ))}
          </div>
        )}

        {due.length === 0 && m.cards.length > 0 && (
          <p className="mt-4 text-center text-sm text-ink-dim">
            Nothing due. Next card comes back{' '}
            {m.cards.map((c) => c.dueOn).sort()[0] === todayKey() ? 'today' : 'soon'}. 🧠
          </p>
        )}
      </Panel>

      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>New card</PanelTitle>
        <div className="space-y-2">
          <Input
            value={deck}
            onChange={(e) => setDeck(e.target.value)}
            placeholder="Deck (Anatomy, Pharm, Path…)"
            list="decks"
          />
          <datalist id="decks">
            {decks.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
          <Input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Front — the question" />
          <Textarea
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder="Back — the answer"
            rows={2}
          />
          <Button variant="solid" accent={room.accent} onClick={add}>
            Add card
          </Button>
        </div>

        {m.cards.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {m.cards.slice(0, 12).map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-xl border border-line/40 bg-night/30 px-3 py-2 text-sm"
              >
                <Chip accent={room.accent}>{c.deck}</Chip>
                <span className="min-w-0 flex-1 truncate text-ink-dim">{c.front}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-ink-faint">
                  box {c.box} · {c.dueOn <= todayKey() ? 'due' : c.dueOn.slice(5)}
                </span>
                <DeleteButton
                  label={`Delete ${c.front}`}
                  onClick={() => removeWithUndo(c.front, useMedical, ['cards'], () => m.removeCard(c.id))}
                />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  )
}

/* ------------------------------------------------------ Drugs & conditions */

const RefsTab = () => {
  const m = useMedical()
  const [kind, setKind] = useState<RefKind>('drug')
  const [name, setName] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  const visible = m.refs.filter(
    (r) =>
      !filter.trim() ||
      [r.name, r.category, r.mechanism, r.indications, r.adverse, r.notes]
        .join(' ')
        .toLowerCase()
        .includes(filter.toLowerCase()),
  )

  return (
    <Panel accent={room.accent}>
      <PanelTitle accent={room.accent}>Your reference</PanelTitle>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={kind} onChange={(e) => setKind((e.target as HTMLSelectElement).value as RefKind)}>
          <option value="drug">💊 Drug</option>
          <option value="condition">🩹 Condition</option>
        </Select>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && name.trim()) {
              m.addRef(kind, name.trim())
              setName('')
            }
          }}
          placeholder={kind === 'drug' ? 'Amiodarone, metformin…' : 'Sarcoidosis, DKA…'}
        />
        <Button
          variant="solid"
          accent={room.accent}
          onClick={() => {
            if (!name.trim()) return
            m.addRef(kind, name.trim())
            setName('')
          }}
        >
          Add
        </Button>
      </div>

      {m.refs.length > 3 && (
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter…"
          className="mt-2 !py-1.5 text-xs"
        />
      )}

      <div className="mt-4 space-y-2">
        {m.refs.length === 0 && (
          <Empty>Nothing here yet. Add drugs and conditions as you meet them — in your words.</Empty>
        )}
        {visible.map((r) => {
          const isOpen = open === r.id
          return (
            <div key={r.id} className="rounded-xl border border-line/50 bg-night/40">
              <div className="flex items-center gap-3 px-3 py-2.5">
                <span>{r.kind === 'drug' ? '💊' : '🩹'}</span>
                <button onClick={() => setOpen(isOpen ? null : r.id)} className="flex-1 text-left">
                  <span className="text-sm text-ink">{r.name}</span>
                  {r.category && <span className="ml-2 text-xs text-ink-faint">{r.category}</span>}
                </button>
                <button
                  onClick={() => setOpen(isOpen ? null : r.id)}
                  aria-label="Toggle details"
                  className="text-ink-faint"
                >
                  {isOpen ? '▴' : '▾'}
                </button>
                <DeleteButton
                  label={`Delete ${r.name}`}
                  onClick={() => removeWithUndo(r.name, useMedical, ['refs'], () => m.removeRef(r.id))}
                />
              </div>

              {isOpen && (
                <div className="space-y-2 border-t border-line/40 p-3">
                  <Input
                    value={r.category ?? ''}
                    onChange={(e) => m.updateRef(r.id, { category: e.target.value })}
                    placeholder={r.kind === 'drug' ? 'Class' : 'System'}
                    className="!py-1.5 text-xs"
                  />
                  <Textarea
                    value={r.mechanism ?? ''}
                    onChange={(e) => m.updateRef(r.id, { mechanism: e.target.value })}
                    placeholder={r.kind === 'drug' ? 'Mechanism of action' : 'Pathophysiology'}
                    rows={2}
                    className="text-xs"
                  />
                  <Textarea
                    value={r.indications ?? ''}
                    onChange={(e) => m.updateRef(r.id, { indications: e.target.value })}
                    placeholder={r.kind === 'drug' ? 'Indications' : 'Presentation'}
                    rows={2}
                    className="text-xs"
                  />
                  <Textarea
                    value={r.adverse ?? ''}
                    onChange={(e) => m.updateRef(r.id, { adverse: e.target.value })}
                    placeholder={r.kind === 'drug' ? 'Adverse effects · contraindications' : 'Management'}
                    rows={2}
                    className="text-xs"
                  />
                  <Textarea
                    value={r.notes ?? ''}
                    onChange={(e) => m.updateRef(r.id, { notes: e.target.value })}
                    placeholder="Your own notes, mnemonics, exam traps"
                    rows={2}
                    className="text-xs"
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

/* -------------------------------------------------------------------- Room */

export default function ClinicRoom() {
  const cards = useMedical((s) => s.cards)
  const due = dueCards(cards).length

  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (
        <>
          {due > 0 && tab !== 'cards' && (
            <div
              className="rounded-xl border px-3 py-2 text-sm"
              style={{ borderColor: `${room.accent}44`, background: `${room.accent}0d`, color: room.accent }}
            >
              🃏 {due} card{due === 1 ? '' : 's'} due — the Flashcards tab is waiting.
            </div>
          )}
          {tab === 'cards' ? <CardsTab /> : tab === 'refs' ? <RefsTab /> : <CasesTab />}
        </>
      )}
    </TabbedRoom>
  )
}
