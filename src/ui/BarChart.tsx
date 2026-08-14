export interface Bar {
  label: string
  value: number
  /** overrides the chart accent for this bar */
  color?: string
}

/**
 * A small, honest bar chart. Sparklines look nice but you can't read a number
 * off them — this shows the value on the bar it belongs to.
 */
export const BarChart = ({
  bars,
  accent,
  unit = '',
  height = 96,
}: {
  bars: Bar[]
  accent: string
  unit?: string
  height?: number
}) => {
  const max = Math.max(1, ...bars.map((b) => Math.abs(b.value)))

  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {bars.map((b, i) => {
          const h = Math.abs(b.value) === 0 ? 2 : Math.max(3, (Math.abs(b.value) / max) * height)
          return (
            <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
              {b.value !== 0 && (
                <span className="text-[10px] tabular-nums text-ink-dim">
                  {b.value >= 1000 ? `${(b.value / 1000).toFixed(1)}k` : Math.round(b.value)}
                </span>
              )}
              <div
                className="w-full rounded-t-md transition-all duration-500"
                style={{
                  height: h,
                  background: b.color ?? accent,
                  opacity: b.value === 0 ? 0.25 : 0.85,
                }}
              />
            </div>
          )
        })}
      </div>
      <div className="mt-1 flex gap-1.5">
        {bars.map((b, i) => (
          <span key={i} className="flex-1 truncate text-center text-[10px] text-ink-faint">
            {b.label}
          </span>
        ))}
      </div>
      {unit && <p className="mt-1 text-center text-[10px] text-ink-faint">{unit}</p>}
    </div>
  )
}
