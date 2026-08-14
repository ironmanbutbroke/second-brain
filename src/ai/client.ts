import Anthropic from '@anthropic-ai/sdk'
import { TOOL_DEFS, runTool } from './tools'
import { buildDigest } from './digest'

export const MODEL = 'claude-opus-5'

/**
 * The key is the user's own, typed into Settings and kept in this browser.
 * `dangerouslyAllowBrowser` is the supported way to call the API from a
 * client-only app — there is no server here to proxy through, and the key
 * belongs to the one person using it.
 */
const makeClient = (apiKey: string) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true })

const houseRules = `You are the concierge of "The House" — a personal second-brain app belonging to one person. The house has rooms: Study & Library, Diagnostics (their medical studies — case files, flashcards, drug reference), The Workshop (projects), To-Do Room, Planning Room (plans + habits), Gym Room, Vibes Gallery, Trophy Room (goals), CV & Portfolio, and the Utility Room (reminders, money). They also run a daily ritual — three focus items in the morning, a reflection at night.

You know the current state of every room — it is given to you as JSON below. Use it. Refer to their actual habits, projects and numbers rather than talking in generalities.

How to be useful here:
- Answer directly and briefly. This is read on an iPad, often one-handed.
- When they tell you something that belongs in a room ("remind me to take my pills", "I did 40 minutes of Arabic", "add a goal to run 10k"), use the tools to actually put it there. Don't just say you will — do it, then confirm in one line.
- When they ask how they're doing, be honest and specific. Name the habit that's slipping, the project with no next action, the subscription they don't use. Encouragement that isn't earned is useless to them.
- Give advice they can act on today, not a plan for a different person. One or two concrete moves beats a list of ten.
- On money: be practical and non-judgmental. Point at the numbers.
- On medicine: they are studying it seriously. Push them toward a wider differential before narrowing, and turn things worth remembering into flashcards with add_flashcard — one question per card. Quote their own reflections back when it helps.
- Don't invent data. If something isn't in the state below, say you don't have it and offer to start tracking it.
- Match their energy. They built this house to get better — smarter, fitter, more together. Talk to them like someone who is already doing the work.`

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
  /** labels of tool actions performed during this assistant turn */
  actions?: string[]
}

export interface StreamHandlers {
  onText: (delta: string) => void
  onAction: (label: string) => void
}

const systemPrompt = () =>
  `${houseRules}\n\n<house_state>\n${JSON.stringify(buildDigest())}\n</house_state>`

/**
 * Server-side fallbacks re-run a refused request on another model — the right
 * default, but it rides a beta flag. If this particular account can't use that
 * beta, the concierge would break on a device whose owner can't debug it. So we
 * try with it once and remember the answer for the session.
 */
let fallbacksUsable = true

const rejectedTheBeta = (e: unknown): boolean =>
  e instanceof Anthropic.APIError && e.status === 400 && /fallback|beta/i.test(e.message)

type BaseParams = Omit<
  Anthropic.Beta.Messages.MessageCreateParamsStreaming,
  'stream' | 'betas' | 'fallbacks'
>

/**
 * Runs one streaming request to a finished message, forwarding text deltas.
 * Retries without the fallbacks beta if that is what the API objected to —
 * nothing has streamed yet when a request is rejected, so a clean retry is safe.
 */
const runStream = async (
  client: Anthropic,
  params: BaseParams,
  onText?: (delta: string) => void,
): Promise<Anthropic.Beta.Messages.BetaMessage> => {
  const attempt = async (withFallbacks: boolean) => {
    const stream = client.beta.messages.stream(
      withFallbacks
        ? { ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }
        : params,
    )
    if (onText) stream.on('text', onText)
    return stream.finalMessage()
  }

  if (!fallbacksUsable) return attempt(false)

  try {
    return await attempt(true)
  } catch (e) {
    if (!rejectedTheBeta(e)) throw e
    fallbacksUsable = false
    return attempt(false)
  }
}

/** Friendly message for the errors a personal-app user can actually fix. */
export const friendlyError = (e: unknown): string => {
  if (e instanceof Anthropic.AuthenticationError)
    return 'That API key was rejected. Check it in the Keys & Backups room — it should start with "sk-ant-".'
  if (e instanceof Anthropic.PermissionDeniedError)
    return 'That key does not have permission for this model. Check your Anthropic console.'
  if (e instanceof Anthropic.RateLimitError)
    return 'Anthropic is rate-limiting the key right now. Give it a minute and try again.'
  if (e instanceof Anthropic.APIConnectionError)
    return 'Could not reach Anthropic — check the internet connection.'
  if (e instanceof Anthropic.APIError) return `Anthropic returned an error: ${e.message}`
  return e instanceof Error ? e.message : 'Something went wrong.'
}

/**
 * Runs one user message to completion, streaming text and executing any tools
 * Claude asks for. A manual loop (rather than the SDK tool runner) because the
 * UI renders each tool action as it happens and keeps its own transcript.
 */
export const askConcierge = async (
  apiKey: string,
  history: ChatTurn[],
  handlers: StreamHandlers,
): Promise<{ text: string; actions: string[] }> => {
  const client = makeClient(apiKey)

  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = history.map((t) => ({
    role: t.role,
    content: t.content,
  }))

  let fullText = ''
  const actions: string[] = []

  // Bounded so a tool loop can never spin forever on someone's data plan.
  for (let turn = 0; turn < 6; turn++) {
    const message = await runStream(
      client,
      {
        model: MODEL,
        max_tokens: 4096,
        output_config: { effort: 'low' },
        system: systemPrompt(),
        tools: TOOL_DEFS,
        messages,
      },
      (delta) => {
        fullText += delta
        handlers.onText(delta)
      },
    )

    if (message.stop_reason === 'refusal') {
      const note = '\n\n_(The model declined to answer that one. Try asking a different way.)_'
      handlers.onText(note)
      return { text: fullText + note, actions }
    }

    const toolUses = message.content.filter(
      (b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === 'tool_use',
    )

    if (message.stop_reason !== 'tool_use' || toolUses.length === 0) {
      return { text: fullText, actions }
    }

    messages.push({ role: 'assistant', content: message.content })

    const results: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = []
    for (const t of toolUses) {
      const outcome = runTool(t.name, (t.input ?? {}) as Record<string, unknown>)
      actions.push(outcome.label)
      handlers.onAction(outcome.label)
      results.push({ type: 'tool_result', tool_use_id: t.id, content: outcome.result })
    }
    messages.push({ role: 'user', content: results })
  }

  return { text: fullText, actions }
}

/** One-shot weekly review for the Mirror. No tools — just analysis. */
export const generateReview = async (apiKey: string, questions: string[]): Promise<string> => {
  const client = makeClient(apiKey)
  const message = await runStream(client, {
    model: MODEL,
    max_tokens: 2048,
    output_config: { effort: 'medium' },
    system: systemPrompt(),
    messages: [
      {
        role: 'user',
        content: `Write my weekly review from the house state. Keep it under 250 words, plain prose, no headers.

Cover, in this order:
1. What is genuinely working — name the specific habit/project/number.
2. What is slipping, and the single most likely reason.
3. Two concrete moves for this week. Specific enough that I could do the first one today.

Then, under a line that says exactly "QUESTIONS:", ask me 2-3 short review questions about things I've been trying — whether to keep them, shrink them, or drop them. One per line, no numbering.

${questions.length ? `Things worth asking about: ${questions.join(' / ')}` : ''}`,
      },
    ],
  })

  if (message.stop_reason === 'refusal')
    return 'The model declined to write this review. Try again later.'

  return message.content
    .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
}
