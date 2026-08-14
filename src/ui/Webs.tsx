/**
 * Corner webs for the Hall. They sit at z-0 with the Hall's content lifted to
 * z-10 above them — a negative z-index would bury them behind the page
 * background, which `html` paints. Drawn as SVG so they stay crisp at any size, and
 * anchored in the corners the way you'd actually shoot them — not a wallpaper
 * tile. They only go red when spider-sense is actually tingling.
 */
const CORNERS = [
  { key: 'tl', style: { top: 0, left: 0 }, flip: '' },
  { key: 'tr', style: { top: 0, right: 0 }, flip: 'scaleX(-1)' },
  { key: 'bl', style: { bottom: 0, left: 0 }, flip: 'scaleY(-1)' },
  { key: 'br', style: { bottom: 0, right: 0 }, flip: 'scale(-1,-1)' },
] as const

/** One corner: spokes from (0,0) plus sagging cross-strands. */
const CornerWeb = ({ alert }: { alert: boolean }) => {
  const angles = [10, 30, 50, 70]
  const rings = [70, 128, 190, 258]
  const pt = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180
    return [r * Math.cos(a), r * Math.sin(a)] as const
  }

  return (
    <svg viewBox="0 0 300 300" width="300" height="300" aria-hidden focusable="false">
      <g
        fill="none"
        stroke={alert ? '#e6283f' : '#9db4ec'}
        strokeLinecap="round"
        strokeWidth="1.3"
      >
        {angles.map((a) => {
          const [x, y] = pt(a, 300)
          return <line key={a} x1="0" y1="0" x2={x} y2={y} />
        })}
        {rings.map((r) => {
          let d = ''
          for (let i = 0; i < angles.length - 1; i++) {
            const [x1, y1] = pt(angles[i], r)
            const [x2, y2] = pt(angles[i + 1], r)
            const [cx, cy] = pt((angles[i] + angles[i + 1]) / 2, r * 0.84)
            if (i === 0) d += `M${x1} ${y1} `
            d += `Q${cx} ${cy} ${x2} ${y2} `
          }
          return <path key={r} d={d} />
        })}
      </g>
    </svg>
  )
}

export const Webs = ({ alert = false }: { alert?: boolean }) => (
  <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
    {CORNERS.map((c, i) => (
      <div
        key={c.key}
        className="web-strand absolute"
        style={{
          ...c.style,
          transform: c.flip,
          transformOrigin: 'center',
          animationDelay: `${i * 90}ms`,
          // the tension animation lands on this value and holds it
          ['--web-opacity' as string]: alert ? 0.42 : 0.14,
          opacity: alert ? 0.42 : 0.14,
        }}
      >
        {/* the pulse lives on its own element so it can't fight the
            tension animation over the `animation` shorthand */}
        <div className={alert ? 'web-alert' : ''}>
          <CornerWeb alert={alert} />
        </div>
      </div>
    ))}
  </div>
)
