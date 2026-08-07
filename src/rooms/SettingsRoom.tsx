import { useRef, useState } from 'react'
import { RoomShell } from '../ui/RoomShell'
import { Button, Input, Panel, PanelTitle } from '../ui/kit'
import { roomById } from './registry'
import { useSettings } from '../store/settings'
import { downloadBackup, restoreBackup, wipeEverything } from '../lib/backup'

const room = roomById('settings')

export default function SettingsRoom() {
  const { apiKey, setApiKey, ownerName, setOwnerName } = useSettings()
  const [draft, setDraft] = useState(apiKey)
  const [reveal, setReveal] = useState(false)
  const [saved, setSaved] = useState(false)
  const [includeKey, setIncludeKey] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [confirmWipe, setConfirmWipe] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const masked = apiKey ? `${apiKey.slice(0, 11)}${'•'.repeat(18)}${apiKey.slice(-4)}` : ''

  const onRestore = async (file: File | undefined) => {
    if (!file) return
    setErr('')
    setMsg('')
    try {
      await restoreBackup(file)
      setMsg('Backup restored. Reloading the house…')
      setTimeout(() => window.location.reload(), 900)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not restore that file.')
    }
  }

  return (
    <RoomShell room={room}>
      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Who lives here</PanelTitle>
        <Input
          value={ownerName}
          onChange={(e) => setOwnerName(e.target.value)}
          placeholder="Your name (used to greet you in the Hall)"
        />
      </Panel>

      <Panel accent="#f0b866">
        <PanelTitle accent="#f0b866">The concierge's key</PanelTitle>
        <p className="mb-3 text-xs leading-relaxed text-ink-faint">
          Your Anthropic API key. It is stored only in this browser and is sent nowhere except
          directly to api.anthropic.com when you talk to the concierge. Get one at{' '}
          <a
            href="https://console.anthropic.com/settings/keys"
            target="_blank"
            rel="noreferrer"
            className="text-candle underline"
          >
            console.anthropic.com
          </a>
          .
        </p>

        {apiKey && !reveal ? (
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-xl border border-line bg-night/60 px-3 py-2 text-xs text-ink-dim">
              {masked}
            </code>
            <Button onClick={() => { setReveal(true); setDraft(apiKey) }}>Change</Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="sk-ant-…"
              autoComplete="off"
              spellCheck={false}
            />
            <Button
              variant="solid"
              onClick={() => {
                setApiKey(draft)
                setReveal(false)
                setSaved(true)
                setTimeout(() => setSaved(false), 2000)
              }}
            >
              Save key
            </Button>
          </div>
        )}
        {saved && <p className="mt-2 text-xs text-green-400">Saved. The concierge is awake. 🕯️</p>}
        {apiKey && (
          <button
            onClick={() => {
              setApiKey('')
              setDraft('')
              setReveal(false)
            }}
            className="mt-2 text-xs text-ink-faint hover:text-red-400"
          >
            remove key
          </button>
        )}
      </Panel>

      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Backups</PanelTitle>
        <p className="mb-3 text-xs leading-relaxed text-ink-faint">
          Everything in this house lives on this device only — nothing is on a server. Export a
          backup now and then, and keep it somewhere safe. Importing replaces what's here.
        </p>

        <label className="mb-3 flex items-center gap-2 text-xs text-ink-dim">
          <input
            type="checkbox"
            checked={includeKey}
            onChange={(e) => setIncludeKey(e.target.checked)}
            className="accent-[var(--color-candle)]"
          />
          include my API key in the backup file
        </label>

        <div className="flex flex-wrap gap-2">
          <Button variant="solid" accent={room.accent} onClick={() => downloadBackup(includeKey)}>
            ⬇ Export backup
          </Button>
          <Button onClick={() => fileRef.current?.click()}>⬆ Import backup</Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => onRestore(e.target.files?.[0])}
          />
        </div>
        {msg && <p className="mt-2 text-xs text-green-400">{msg}</p>}
        {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
      </Panel>

      <Panel accent={room.accent}>
        <PanelTitle accent={room.accent}>Living on your iPad</PanelTitle>
        <ol className="list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-ink-dim">
          <li>Open this page in Safari.</li>
          <li>
            Tap <strong className="text-ink">Share</strong> → <strong className="text-ink">Add to Home Screen</strong>.
          </li>
          <li>Open it from the home screen — it runs full-screen, offline, like a real app.</li>
        </ol>
        <p className="mt-2 text-[11px] text-ink-faint">
          Installing it also protects your data: Safari can clear storage for sites you haven't
          visited in a while, but installed apps are exempt.
        </p>
      </Panel>

      <Panel>
        <PanelTitle accent="#e07070">Danger</PanelTitle>
        {confirmWipe ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex-1 text-xs text-red-300">
              This erases every room, photo and setting on this device. Export a backup first.
            </p>
            <Button
              variant="danger"
              onClick={async () => {
                await wipeEverything()
                window.location.reload()
              }}
            >
              Yes, burn it down
            </Button>
            <Button variant="quiet" onClick={() => setConfirmWipe(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setConfirmWipe(true)}>
            Erase everything
          </Button>
        )}
      </Panel>
    </RoomShell>
  )
}
