export interface TabDef {
  id: string
  label: string
  icon?: string
}

export const Tabs = ({
  tabs,
  active,
  onChange,
  accent,
}: {
  tabs: TabDef[]
  active: string
  onChange: (id: string) => void
  accent: string
}) => (
  <div
    className="no-print -mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    role="tablist"
    aria-label="Sections"
  >
    <div className="inline-flex min-w-full gap-1.5 rounded-2xl border border-line/70 bg-panel/50 p-1.5">
      {tabs.map((t) => {
        const on = t.id === active
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className="flex-1 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98]"
            style={{
              background: on ? `${accent}1f` : 'transparent',
              color: on ? accent : 'var(--color-ink-dim)',
              boxShadow: on ? `inset 0 0 0 1px ${accent}55` : 'none',
            }}
          >
            {t.icon && <span className="mr-1.5">{t.icon}</span>}
            {t.label}
          </button>
        )
      })}
    </div>
  </div>
)
