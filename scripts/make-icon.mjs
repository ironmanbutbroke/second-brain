/**
 * Generates public/icons/icon.svg — the house, webbed.
 *
 * Original artwork in the spider/web idiom rather than any traced official
 * character art: it's a private app, and a hand-built radial web survives
 * 192px far better than a face would.
 *
 * Run: node scripts/make-icon.mjs
 */
import { writeFileSync } from 'node:fs'

const S = 512
const HUB = { x: 256, y: 118 }

// A fan of spokes from a hub just above the roof peak, sweeping down and out
// past the corners so the web reaches every edge.
const FROM = -22
const TO = 202
const SPOKES = 11
const RINGS = [78, 158, 244, 338, 444]
const REACH = 660

const rad = (deg) => (deg * Math.PI) / 180
const at = (deg, r) => ({
  x: HUB.x + Math.cos(rad(deg)) * r,
  y: HUB.y + Math.sin(rad(deg)) * r,
})
const n = (v) => Math.round(v * 10) / 10

const angles = Array.from(
  { length: SPOKES },
  (_, i) => FROM + ((TO - FROM) * i) / (SPOKES - 1),
)

const spokes = angles
  .map((a) => {
    const p = at(a, REACH)
    return `M${HUB.x} ${HUB.y} L${n(p.x)} ${n(p.y)}`
  })
  .join(' ')

// Rings sag toward the hub between spokes — that droop is what makes it read
// as a web instead of a dartboard.
const rings = RINGS.map((r) => {
  let d = ''
  for (let i = 0; i < angles.length - 1; i++) {
    const a = angles[i]
    const b = angles[i + 1]
    const p1 = at(a, r)
    const p2 = at(b, r)
    const c = at((a + b) / 2, r * 0.87)
    if (i === 0) d += `M${n(p1.x)} ${n(p1.y)} `
    d += `Q${n(c.x)} ${n(c.y)} ${n(p2.x)} ${n(p2.y)} `
  }
  return d.trim()
}).join(' ')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="#1b2547"/>
      <stop offset="0.55" stop-color="#131a33"/>
      <stop offset="1" stop-color="#0b0f1e"/>
    </linearGradient>
    <radialGradient id="doorglow" cx="0.5" cy="0.78" r="0.5">
      <stop offset="0" stop-color="#ff5b6a" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#ff5b6a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e8283f"/>
      <stop offset="1" stop-color="#b31229"/>
    </linearGradient>
    <clipPath id="tile">
      <rect width="${S}" height="${S}" rx="112"/>
    </clipPath>
  </defs>

  <rect width="${S}" height="${S}" rx="112" fill="url(#bg)"/>

  <g clip-path="url(#tile)">
    <!-- the web, spun from a hub above the roof -->
    <g fill="none" stroke="#ff3b52" stroke-linecap="round" opacity="0.52">
      <path d="${spokes}" stroke-width="6"/>
      <path d="${rings}" stroke-width="5"/>
    </g>
    <!-- a second pass, brighter near the hub, so the centre doesn't go flat -->
    <g fill="none" stroke="#ff7d8c" stroke-linecap="round" opacity="0.5">
      <path d="${rings.split(' M')[0]}" stroke-width="4"/>
    </g>

    <circle cx="256" cy="392" r="150" fill="url(#doorglow)"/>

    <!-- the house: solid, so the web reads behind it and not through it -->
    <path d="M256 118 L436 258 L400 258 L400 424 Q400 440 384 440 L128 440 Q112 440 112 424 L112 258 L76 258 Z"
          fill="#0d1326" stroke="url(#wall)" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/>

    <!-- lit doorway -->
    <path d="M212 440 L212 320 Q212 296 236 296 L276 296 Q300 296 300 320 L300 440 Z"
          fill="#ff5262" opacity="0.22"/>
    <path d="M212 440 L212 320 Q212 296 236 296 L276 296 Q300 296 300 320 L300 440"
          fill="none" stroke="#ff8b97" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>

    <!-- the spider, sitting at the hub on the roof peak -->
    <g stroke="#ffe3e7" stroke-width="9" stroke-linecap="round" fill="none">
      <path d="M239 96 C222 82 214 70 212 56"/>
      <path d="M240 108 C221 104 208 100 196 92"/>
      <path d="M240 120 C221 126 209 133 200 145"/>
      <path d="M243 131 C231 145 226 158 225 173"/>
      <path d="M273 96 C290 82 298 70 300 56"/>
      <path d="M272 108 C291 104 304 100 316 92"/>
      <path d="M272 120 C291 126 303 133 312 145"/>
      <path d="M269 131 C281 145 286 158 287 173"/>
    </g>
    <ellipse cx="256" cy="98" rx="15" ry="13" fill="#ffe3e7"/>
    <ellipse cx="256" cy="124" rx="20" ry="25" fill="#ffe3e7"/>
  </g>
</svg>
`

writeFileSync(new URL('../public/icons/icon.svg', import.meta.url), svg)
console.log('wrote public/icons/icon.svg')
