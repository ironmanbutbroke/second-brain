import { useMemo, useState } from 'react'
import { Button, Empty, Input, Panel, PanelTitle } from '../ui/kit'
import { localInsights, reviewQuestions } from '../ai/digest'
import { useHouseDigest } from '../ai/useHouseDigest'
import { friendlyError, generateReview } from '../ai/client'
import { useSettings } from '../store/settings'
import { fmtTimeAgo } from '../lib/dates'

const TONE: Record<string, { dot: string; color: string }> = {
  good: { dot: '#84c284', color: '#c8dcc8' },
  warn: { dot: '#e0b45f', color: '#e5d4b0' },
  idle: { dot: '#6f6250', color: '#a8977e' },
}

/** The analysis corner of the Hall: local analytics always, AI review on demand. */
export const Mirror = () => {
  const { apiKey, lastReview, setLastReview, addReviewAnswer, reviewAnswers } = useSettings()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})

  const digest = useHouseDigest()
  const insights = useMemo(() => localInsights(digest), [digest])
  const localQuestions = useMemo(() => reviewQuestions(digest), [digest])

  // The AI review puts its questions after a "QUESTIONS:" line.
  const { prose, aiQuestions } = useMemo(() => {
    if (!lastReview) return { prose: '', aiQuestions: [] as string[] }
    const [body, qs] = lastReview.text.split(/^QUESTIONS:\s*$/m)
    return {
      prose: (body ?? '').trim(),
      aiQuestions: (qs ?? '')
        .split('\n')
        .map((l) => l.replace(/^[-•\d.\s]+/, '').trim())
        .filter(Boolean),
    }
  }, [lastReview])

  const questions = aiQuestions.length > 0 ? aiQuestions : localQuestions

  const runReview = async () => {
    setBusy(true)
    setError('')
    try {
      const text = await generateReview(apiKey, localQuestions)
      setLastReview(text)
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel accent="#f0b866">
      <PanelTitle
        accent="#f0b866"
        right={
          apiKey ? (
            <Button variant="ghost" accent="#f0b866" onClick={runReview} disabled={busy}>
              {busy ? 'looking…' : lastReview ? '↻ new review' : '✨ AI review'}
            </Button>
          ) : undefined
        }
      >
        The Mirror
      </PanelTitle>

      <ul className="space-y-2">
        {insights.map((ins, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
            <span
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: TONE[ins.tone].dot }}
            />
            <span style={{ color: TONE[ins.tone].color }}>{ins.text}</span>
          </li>
        ))}
      </ul>

      {lastReview && (
        <div className="mt-4 rounded-xl border border-candle/25 bg-candle/[0.04] p-3.5">
          <p className="mb-2 text-[11px] uppercase tracking-wider text-candle/70">
            Review · {fmtTimeAgo(lastReview.at)}
          </p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{prose}</p>
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-xl border border-red-900/50 bg-red-950/30 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      <div className="mt-4">
        <p className="mb-2 text-[11px] uppercase tracking-wider text-ink-faint">
          Worth deciding on
        </p>
        <div className="space-y-2.5">
          {questions.length === 0 && <Empty>Nothing to review yet.</Empty>}
          {questions.map((q) => (
            <div key={q} className="rounded-xl border border-line/50 bg-night/40 p-3">
              <p className="text-sm text-ink-dim">{q}</p>
              <div className="mt-2 flex gap-2">
                <Input
                  value={answers[q] ?? ''}
                  onChange={(e) => setAnswers((s) => ({ ...s, [q]: e.target.value }))}
                  onKeyDown={(e) => {
                    const v = (answers[q] ?? '').trim()
                    if (e.key === 'Enter' && v) {
                      addReviewAnswer(q, v)
                      setAnswers((s) => ({ ...s, [q]: '' }))
                    }
                  }}
                  placeholder="Keep it / shrink it / drop it — and why"
                  className="!py-1.5 text-xs"
                />
                <Button
                  variant="quiet"
                  onClick={() => {
                    const v = (answers[q] ?? '').trim()
                    if (!v) return
                    addReviewAnswer(q, v)
                    setAnswers((s) => ({ ...s, [q]: '' }))
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {reviewAnswers.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-[11px] uppercase tracking-wider text-ink-faint">
            Past decisions ({reviewAnswers.length})
          </summary>
          <ul className="mt-2 space-y-1.5">
            {reviewAnswers.slice(0, 8).map((a) => (
              <li key={a.id} className="text-xs">
                <span className="text-ink-faint">{a.question}</span>
                <br />
                <span className="text-ink-dim">→ {a.answer}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Panel>
  )
}
