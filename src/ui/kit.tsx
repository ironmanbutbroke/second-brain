import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'

export const Panel = ({
  children,
  className = '',
  accent,
}: {
  children: ReactNode
  className?: string
  accent?: string
}) => (
  <section
    className={`rounded-2xl border border-line/80 bg-panel/70 backdrop-blur-sm p-4 sm:p-5 ${className}`}
    style={accent ? { boxShadow: `inset 0 1px 0 0 ${accent}18, 0 12px 34px -18px #000` } : undefined}
  >
    {children}
  </section>
)

export const PanelTitle = ({
  children,
  right,
  accent,
}: {
  children: ReactNode
  right?: ReactNode
  accent?: string
}) => (
  <header className="flex items-baseline justify-between gap-3 mb-3">
    <h2
      className="font-[family-name:var(--font-display)] text-lg sm:text-xl tracking-wide"
      style={accent ? { color: accent } : undefined}
    >
      {children}
    </h2>
    {right}
  </header>
)

export const Button = ({
  children,
  variant = 'ghost',
  accent,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'solid' | 'ghost' | 'quiet' | 'danger'
  accent?: string
}) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-colors min-h-[40px] disabled:opacity-40 disabled:cursor-not-allowed select-none'
  const styles: Record<string, string> = {
    solid: 'text-night',
    ghost: 'border border-line text-ink hover:bg-panel-2 active:bg-panel-2',
    quiet: 'text-ink-dim hover:text-ink hover:bg-panel-2',
    danger: 'border border-red-900/60 text-red-300 hover:bg-red-950/40',
  }
  return (
    <button
      {...rest}
      className={`${base} ${styles[variant]} ${className}`}
      style={
        variant === 'solid'
          ? { background: accent ?? 'var(--color-candle)', ...rest.style }
          : variant === 'ghost' && accent
            ? { borderColor: `${accent}55`, color: accent, ...rest.style }
            : rest.style
      }
    >
      {children}
    </button>
  )
}

export const Input = ({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...rest}
    className={`w-full rounded-xl border border-line bg-night/60 px-3 py-2 text-ink placeholder:text-ink-faint outline-none focus:border-candle/60 min-h-[40px] ${className}`}
  />
)

export const Textarea = ({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea
    {...rest}
    className={`w-full rounded-xl border border-line bg-night/60 px-3 py-2 text-ink placeholder:text-ink-faint outline-none focus:border-candle/60 resize-y ${className}`}
  />
)

export const Select = ({
  className = '',
  children,
  ...rest
}: InputHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) => (
  <select
    {...(rest as object)}
    className={`rounded-xl border border-line bg-night/60 px-3 py-2 text-ink outline-none focus:border-candle/60 min-h-[40px] ${className}`}
  >
    {children}
  </select>
)

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="text-ink-faint text-sm italic py-6 text-center leading-relaxed">{children}</p>
)

export const Chip = ({
  children,
  accent,
  onClick,
  active,
}: {
  children: ReactNode
  accent?: string
  onClick?: () => void
  active?: boolean
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={!onClick}
    className="rounded-full border px-2.5 py-1 text-xs transition-colors disabled:cursor-default"
    style={{
      borderColor: active ? (accent ?? 'var(--color-candle)') : 'var(--color-line)',
      color: active ? (accent ?? 'var(--color-candle)') : 'var(--color-ink-dim)',
      background: active ? `${accent ?? '#f0b866'}14` : 'transparent',
    }}
  >
    {children}
  </button>
)

export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => (
  <div className="rounded-xl border border-line/70 bg-night/40 px-3 py-2.5">
    <div className="text-xl font-semibold text-ink tabular-nums">{value}</div>
    <div className="text-[11px] uppercase tracking-wider text-ink-faint mt-0.5">{label}</div>
    {hint && <div className="text-[11px] text-ink-dim mt-1">{hint}</div>}
  </div>
)

export const Bar = ({ pct, accent }: { pct: number; accent: string }) => (
  <div className="h-1.5 w-full rounded-full bg-night/80 overflow-hidden">
    <div
      className="h-full rounded-full transition-all duration-500"
      style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: accent }}
    />
  </div>
)

/**
 * Always visible — never hover-gated. A touch screen has no hover, so a
 * `group-hover:opacity-100` delete button simply does not exist on an iPad.
 */
export const DeleteButton = ({
  onClick,
  label,
  className = '',
}: {
  onClick: () => void
  label: string
  className?: string
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={`shrink-0 rounded-lg px-2 py-1 text-sm leading-none text-ink-faint/70 transition-colors hover:bg-red-950/40 hover:text-red-400 active:bg-red-950/60 active:text-red-400 ${className}`}
  >
    ✕
  </button>
)

/** −/+ stepper used for weights, lecture counts and anything else countable. */
export const Stepper = ({
  value,
  onChange,
  step = 1,
  min = 0,
  max,
  suffix,
  accent,
}: {
  value: number
  onChange: (next: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
  accent?: string
}) => {
  const set = (next: number) => {
    const clamped = Math.max(min, max !== undefined ? Math.min(max, next) : next)
    onChange(Number(clamped.toFixed(2)))
  }
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-night/50">
      <button
        type="button"
        onClick={() => set(value - step)}
        aria-label="Decrease"
        className="min-h-[36px] w-9 rounded-l-xl text-ink-dim transition-colors active:bg-panel-2"
      >
        −
      </button>
      <span
        className="min-w-[3.5rem] text-center text-sm font-medium tabular-nums"
        style={{ color: accent ?? 'var(--color-ink)' }}
      >
        {value}
        {suffix}
      </span>
      <button
        type="button"
        onClick={() => set(value + step)}
        aria-label="Increase"
        className="min-h-[36px] w-9 rounded-r-xl text-ink-dim transition-colors active:bg-panel-2"
      >
        +
      </button>
    </div>
  )
}

export const IconButton = ({
  children,
  label,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button
    {...rest}
    aria-label={label}
    title={label}
    className="rounded-lg px-2 py-1 text-ink-faint hover:text-ink hover:bg-panel-2 transition-colors min-h-[32px]"
  >
    {children}
  </button>
)
