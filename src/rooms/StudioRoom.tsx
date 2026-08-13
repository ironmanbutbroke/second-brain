import { useState } from 'react'
import { TabbedRoom } from '../ui/RoomShell'
import { Button, Chip, Empty, Input, Panel, PanelTitle, Textarea } from '../ui/kit'
import { roomById } from './registry'
import { useStudio, type CVEntry } from '../store/studio'

const room = roomById('studio')

const TABS = [
  { id: 'cv', label: 'CV', icon: '\u{1F4C4}' },
  { id: 'portfolio', label: 'Portfolio', icon: '\u{1F3A8}' },
]

const EntryEditor = ({
  entry,
  section,
}: {
  entry: CVEntry
  section: 'experience' | 'education'
}) => {
  const { updateEntry, removeEntry } = useStudio()
  const [bullet, setBullet] = useState('')

  return (
    <div className="rounded-xl border border-line/50 bg-night/40 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          value={entry.role}
          onChange={(e) => updateEntry(section, entry.id, { role: e.target.value })}
          placeholder={section === 'experience' ? 'Role / title' : 'Degree / course'}
          className="text-sm"
        />
        <Input
          value={entry.org}
          onChange={(e) => updateEntry(section, entry.id, { org: e.target.value })}
          placeholder={section === 'experience' ? 'Company' : 'School'}
          className="text-sm"
        />
      </div>
      <div className="mt-2 flex gap-2">
        <Input
          value={entry.from}
          onChange={(e) => updateEntry(section, entry.id, { from: e.target.value })}
          placeholder="From (2023)"
          className="text-sm"
        />
        <Input
          value={entry.to}
          onChange={(e) => updateEntry(section, entry.id, { to: e.target.value })}
          placeholder="To (now)"
          className="text-sm"
        />
        <Button variant="danger" onClick={() => removeEntry(section, entry.id)}>
          ✕
        </Button>
      </div>

      <ul className="mt-2 space-y-1">
        {entry.bullets.map((b, i) => (
          <li key={i} className="group flex items-start gap-2 text-xs text-ink-dim">
            <span style={{ color: room.accent }}>•</span>
            <span className="flex-1">{b}</span>
            <button
              onClick={() =>
                updateEntry(section, entry.id, {
                  bullets: entry.bullets.filter((_, j) => j !== i),
                })
              }
              aria-label="Remove bullet"
              className="transition-colors hover:text-red-400"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <Input
        value={bullet}
        onChange={(e) => setBullet(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && bullet.trim()) {
            updateEntry(section, entry.id, { bullets: [...entry.bullets, bullet.trim()] })
            setBullet('')
          }
        }}
        placeholder="Add a bullet — what you actually did, with a number if you have one"
        className="mt-2 !py-1.5 text-xs"
      />
    </div>
  )
}

export default function StudioRoom() {
  const s = useStudio()
  const { cv } = s
  const [skill, setSkill] = useState('')
  const [linkLabel, setLinkLabel] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [pieceTitle, setPieceTitle] = useState('')

  const cvPanels = (
      <div className="no-print space-y-5">
        <Panel accent={room.accent}>
          <PanelTitle
            accent={room.accent}
            right={
              <Button variant="ghost" accent={room.accent} onClick={() => window.print()}>
                🖨 Print / save PDF
              </Button>
            }
          >
            Who you are
          </PanelTitle>

          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={cv.name}
              onChange={(e) => s.setCVField('name', e.target.value)}
              placeholder="Your name"
            />
            <Input
              value={cv.headline}
              onChange={(e) => s.setCVField('headline', e.target.value)}
              placeholder="Headline (Backend engineer, designer…)"
            />
            <Input
              value={cv.email}
              onChange={(e) => s.setCVField('email', e.target.value)}
              placeholder="Email"
            />
            <Input
              value={cv.location}
              onChange={(e) => s.setCVField('location', e.target.value)}
              placeholder="Location"
            />
          </div>
          <Textarea
            value={cv.summary}
            onChange={(e) => s.setCVField('summary', e.target.value)}
            placeholder="A short summary — two or three sentences of who you are and what you're good at."
            rows={3}
            className="mt-2 text-sm"
          />

          <div className="mt-3">
            <p className="mb-1.5 text-xs uppercase tracking-wider text-ink-faint">Links</p>
            <div className="flex flex-wrap gap-1.5">
              {cv.links.map((l) => (
                <span
                  key={l.id}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line/60 py-1 pl-3 pr-2 text-xs text-ink-dim"
                >
                  {l.label}
                  <button
                    onClick={() => s.removeLink(l.id)}
                    aria-label="Remove link"
                    className="hover:text-red-400"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <Input
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="GitHub"
                className="sm:w-40 !py-1.5 text-xs"
              />
              <Input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://…"
                className="!py-1.5 text-xs"
              />
              <Button
                onClick={() => {
                  if (!linkLabel.trim() || !linkUrl.trim()) return
                  s.addLink(linkLabel.trim(), linkUrl.trim())
                  setLinkLabel('')
                  setLinkUrl('')
                }}
              >
                Add
              </Button>
            </div>
          </div>

          <div className="mt-3">
            <p className="mb-1.5 text-xs uppercase tracking-wider text-ink-faint">Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {cv.skills.map((sk) => (
                <span
                  key={sk}
                  className="group inline-flex items-center gap-1.5 rounded-full border py-1 pl-3 pr-2 text-xs"
                  style={{ borderColor: `${room.accent}55`, color: room.accent }}
                >
                  {sk}
                  <button
                    onClick={() => s.setCVField('skills', cv.skills.filter((x) => x !== sk))}
                    aria-label={`Remove ${sk}`}
                    className="hover:text-red-400"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <Input
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && skill.trim()) {
                  s.setCVField('skills', [...new Set([...cv.skills, skill.trim()])])
                  setSkill('')
                }
              }}
              placeholder="Add a skill and press enter"
              className="mt-2 !py-1.5 text-xs"
            />
          </div>
        </Panel>

        <Panel accent={room.accent}>
          <PanelTitle
            accent={room.accent}
            right={<Button onClick={() => s.addEntry('experience')}>＋ Add</Button>}
          >
            Experience
          </PanelTitle>
          <div className="space-y-2">
            {cv.experience.length === 0 && <Empty>No experience entries yet.</Empty>}
            {cv.experience.map((e) => (
              <EntryEditor key={e.id} entry={e} section="experience" />
            ))}
          </div>
        </Panel>

        <Panel accent={room.accent}>
          <PanelTitle
            accent={room.accent}
            right={<Button onClick={() => s.addEntry('education')}>＋ Add</Button>}
          >
            Education
          </PanelTitle>
          <div className="space-y-2">
            {cv.education.length === 0 && <Empty>No education entries yet.</Empty>}
            {cv.education.map((e) => (
              <EntryEditor key={e.id} entry={e} section="education" />
            ))}
          </div>
        </Panel>

      </div>
  )

  const portfolioPanel = (
        <Panel accent={room.accent}>
          <PanelTitle accent={room.accent}>Portfolio</PanelTitle>
          <div className="flex gap-2">
            <Input
              value={pieceTitle}
              onChange={(e) => setPieceTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && pieceTitle.trim()) {
                  s.addPiece(pieceTitle.trim())
                  setPieceTitle('')
                }
              }}
              placeholder="A thing you made…"
            />
            <Button
              variant="solid"
              accent={room.accent}
              onClick={() => {
                if (!pieceTitle.trim()) return
                s.addPiece(pieceTitle.trim())
                setPieceTitle('')
              }}
            >
              Add
            </Button>
          </div>

          <div className="mt-3 space-y-2">
            {s.portfolio.length === 0 && <Empty>Nothing in the portfolio yet.</Empty>}
            {s.portfolio.map((p) => (
              <div key={p.id} className="rounded-xl border border-line/50 bg-night/40 p-3">
                <div className="flex gap-2">
                  <Input
                    value={p.title}
                    onChange={(e) => s.updatePiece(p.id, { title: e.target.value })}
                    className="text-sm"
                  />
                  <Button variant="danger" onClick={() => s.removePiece(p.id)}>
                    ✕
                  </Button>
                </div>
                <Textarea
                  value={p.blurb}
                  onChange={(e) => s.updatePiece(p.id, { blurb: e.target.value })}
                  placeholder="What it is and why it's good"
                  rows={2}
                  className="mt-2 text-sm"
                />
                <Input
                  value={p.url ?? ''}
                  onChange={(e) => s.updatePiece(p.id, { url: e.target.value })}
                  placeholder="Link (optional)"
                  className="mt-2 !py-1.5 text-xs"
                />
                <Input
                  value={p.tech.join(', ')}
                  onChange={(e) =>
                    s.updatePiece(p.id, {
                      tech: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Tech / tools, comma separated"
                  className="mt-2 !py-1.5 text-xs"
                />
                {p.tech.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.tech.map((t) => (
                      <Chip key={t} accent={room.accent}>
                        {t}
                      </Chip>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Panel>
  )

  const printSheet = (
      <div className="print-sheet">
        <h1 style={{ fontSize: 26, margin: 0 }}>{cv.name || 'Your Name'}</h1>
        <p style={{ margin: '2px 0 6px', fontSize: 14, fontStyle: 'italic' }}>{cv.headline}</p>
        <p style={{ margin: 0, fontSize: 11 }}>
          {[cv.email, cv.location, ...cv.links.map((l) => `${l.label}: ${l.url}`)]
            .filter(Boolean)
            .join('  ·  ')}
        </p>
        {cv.summary && <p style={{ fontSize: 12, marginTop: 10 }}>{cv.summary}</p>}

        {(['experience', 'education'] as const).map((section) =>
          cv[section].length > 0 ? (
            <div key={section}>
              <h2
                style={{
                  fontSize: 13,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  borderBottom: '1px solid #999',
                  paddingBottom: 2,
                  marginTop: 16,
                }}
              >
                {section}
              </h2>
              {cv[section].map((e) => (
                <div key={e.id} style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <strong>
                      {e.role}
                      {e.org && ` — ${e.org}`}
                    </strong>
                    <span>
                      {e.from}
                      {e.to && ` – ${e.to}`}
                    </span>
                  </div>
                  <ul style={{ margin: '3px 0 0 16px', padding: 0, fontSize: 11.5 }}>
                    {e.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null,
        )}

        {cv.skills.length > 0 && (
          <>
            <h2
              style={{
                fontSize: 13,
                textTransform: 'uppercase',
                letterSpacing: 1,
                borderBottom: '1px solid #999',
                paddingBottom: 2,
                marginTop: 16,
              }}
            >
              Skills
            </h2>
            <p style={{ fontSize: 12 }}>{cv.skills.join(' · ')}</p>
          </>
        )}

        {s.portfolio.length > 0 && (
          <>
            <h2
              style={{
                fontSize: 13,
                textTransform: 'uppercase',
                letterSpacing: 1,
                borderBottom: '1px solid #999',
                paddingBottom: 2,
                marginTop: 16,
              }}
            >
              Portfolio
            </h2>
            {s.portfolio.map((p) => (
              <div key={p.id} style={{ marginTop: 6, fontSize: 11.5 }}>
                <strong>{p.title}</strong>
                {p.url && <span> — {p.url}</span>}
                {p.blurb && <div>{p.blurb}</div>}
                {p.tech.length > 0 && <em>{p.tech.join(', ')}</em>}
              </div>
            ))}
          </>
        )}
      </div>
  )

  return (
    <TabbedRoom room={room} tabs={TABS}>
      {(tab) => (
        <>
          {tab === 'portfolio' ? portfolioPanel : cvPanels}
          {printSheet}
        </>
      )}
    </TabbedRoom>
  )
}
