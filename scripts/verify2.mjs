/**
 * Second pass: the two things the first script couldn't fake — a masonry
 * gallery with genuinely different aspect ratios, and a full
 * export → wipe → import round-trip including the new stores.
 */
import { chromium, devices } from 'playwright'

const URL = 'http://localhost:5173/'
const OUT = '/tmp/claude-0/-home-user-second-brain/220ee1b6-d231-5b15-83ba-13cf6d6aba5b/scratchpad/shots'

const fails = []
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
  if (!ok) fails.push(name)
}

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
const ctx = await browser.newContext({ ...devices['iPad (gen 7)'], hasTouch: true, isMobile: false })
const page = await ctx.newPage()
page.on('pageerror', (e) => fails.push(`pageerror: ${e.message}`))

await page.goto(URL, { waitUntil: 'networkidle' })

/* -------- seed photos of wildly different shapes straight through the store */
await page.evaluate(async () => {
  const png = (w, h, hue) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const x = c.getContext('2d')
    const g = x.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, `hsl(${hue},60%,45%)`)
    g.addColorStop(1, `hsl(${(hue + 60) % 360},60%,25%)`)
    x.fillStyle = g
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#fff'
    x.font = `${Math.round(w / 8)}px sans-serif`
    x.fillText(`${w}×${h}`, 12, h / 2)
    return c.toDataURL('image/png')
  }
  const shapes = [
    [400, 900, 10, 'tall tower', ['travel']],
    [900, 380, 60, 'wide vista', ['travel', 'home']],
    [600, 600, 120, 'square', ['gym']],
    [500, 750, 190, 'portrait', ['gym', 'home']],
    [800, 500, 260, 'landscape', ['travel']],
    [420, 640, 320, 'book cover', ['home']],
  ]
  // reach the store the same way the room does
  const mod = await import('/src/store/gallery.ts')
  for (const [w, h, hue, caption, tags] of shapes) {
    await mod.useGallery.getState().addPhoto(png(w, h, hue), caption, tags)
  }
  mod.useGallery.getState().togglePinned(mod.useGallery.getState().photos[0].id)
})

await page.goto(`${URL}#/gallery`, { waitUntil: 'networkidle' })
await page.waitForTimeout(900)

const imgs = await page.evaluate(() =>
  [...document.querySelectorAll('figure img')].map((i) => ({
    w: i.getBoundingClientRect().width,
    h: i.getBoundingClientRect().height,
    natural: i.naturalWidth / i.naturalHeight,
    rendered: i.getBoundingClientRect().width / i.getBoundingClientRect().height,
  })),
)
check('gallery rendered every pin', imgs.length === 6, `${imgs.length} images`)
const distorted = imgs.filter((i) => Math.abs(i.natural - i.rendered) > 0.06)
check(
  'masonry keeps natural aspect ratios (no crop)',
  distorted.length === 0,
  distorted.map((d) => `${d.natural.toFixed(2)}→${d.rendered.toFixed(2)}`).join(', '),
)
const heights = new Set(imgs.map((i) => Math.round(i.h)))
check('pins are genuinely different heights', heights.size >= 4, `${heights.size} distinct heights`)
await page.screenshot({ path: `${OUT}/11-gallery-masonry.png`, fullPage: true })

/* ------------------------------------------------------------ boards view */
await page.getByRole('tab', { name: /Boards/ }).click()
await page.waitForTimeout(600)
const boardNames = await page.evaluate(() =>
  [...document.querySelectorAll('button p')].map((p) => p.textContent).filter(Boolean),
)
check('boards grouped by tag', boardNames.includes('travel') && boardNames.includes('gym'), boardNames.join(','))
await page.screenshot({ path: `${OUT}/12-gallery-boards.png`, fullPage: true })

await page.getByRole('button', { name: /travel/ }).first().click()
await page.waitForTimeout(500)
const inBoard = await page.locator('figure img').count()
check('opening a board shows only its pins', inBoard === 3, `${inBoard} pins in #travel`)

/* -------------------------------------------- export → wipe → import */
// Seed the two new stores first — a store that has never been written has no
// localStorage key to back up, and an empty backup would pass a naive check.
await page.evaluate(async () => {
  const med = await import('/src/store/medical.ts')
  med.useMedical.getState().addCard('Pharm', 'warfarin antidote', 'vitamin K')
  med.useMedical.getState().addCase('34F pleuritic chest pain')
  const rit = await import('/src/store/ritual.ts')
  rit.useRitual.getState().setFocus(['finish the deck', 'legs day'])
  rit.useRitual.getState().completeMorning()
  rit.useRitual.getState().setReflection('good day, slept badly')
})
await page.waitForTimeout(300)

const backup = await page.evaluate(async () => {
  const mod = await import('/src/lib/backup.ts')
  const b = await mod.buildBackup(false)
  return { json: JSON.stringify(b), keys: Object.keys(b.stores), photoCount: Object.keys(b.photos).length }
})
check('backup includes house:ritual', backup.keys.includes('house:ritual'), backup.keys.join(','))
check('backup includes house:medical', backup.keys.includes('house:medical'), backup.keys.join(','))
check('backup carried the photo blobs', backup.photoCount === 6, `${backup.photoCount} blobs`)

const before = await page.evaluate(() => ({
  photos: JSON.parse(localStorage.getItem('house:gallery')).state.photos.length,
  cards: JSON.parse(localStorage.getItem('house:medical') ?? '{"state":{"cards":[]}}').state.cards.length,
  ritualDays: Object.keys(JSON.parse(localStorage.getItem('house:ritual') ?? '{"state":{"days":{}}}').state.days).length,
}))

await page.evaluate(async () => {
  const mod = await import('/src/lib/backup.ts')
  await mod.wipeEverything()
})
const wiped = await page.evaluate(() => localStorage.getItem('house:gallery'))
check('wipe cleared the stores', wiped === null, String(wiped))

await page.evaluate(async (json) => {
  const mod = await import('/src/lib/backup.ts')
  await mod.restoreBackup(new File([json], 'b.json', { type: 'application/json' }))
}, backup.json)

// come back on the Pins tab, not whichever board we were browsing.
// reload(), not goto() — the URL is already #/gallery, and navigating to an
// identical URL is a same-document no-op that leaves React state intact.
await page.evaluate(() => localStorage.setItem('house:tab:gallery', 'wall'))
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(1200)

const after = await page.evaluate(() => ({
  photos: JSON.parse(localStorage.getItem('house:gallery')).state.photos.length,
  cards: JSON.parse(localStorage.getItem('house:medical') ?? '{"state":{"cards":[]}}').state.cards.length,
  ritualDays: Object.keys(JSON.parse(localStorage.getItem('house:ritual') ?? '{"state":{"days":{}}}').state.days).length,
}))
check('photos round-tripped', after.photos === before.photos, `${before.photos} → ${after.photos}`)
check('flashcards round-tripped', after.cards === before.cards, `${before.cards} → ${after.cards}`)
check('ritual days round-tripped', after.ritualDays === before.ritualDays, `${before.ritualDays} → ${after.ritualDays}`)

// images are loading="lazy", so anything below the fold stays undecoded until
// it scrolls into view — walk the page before counting
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 300) {
    window.scrollTo(0, y)
    await new Promise((r) => setTimeout(r, 60))
  }
})
await page.waitForTimeout(800)
const decode = await page.evaluate(async () => {
  const idb = await import('/src/lib/photos.ts')
  return {
    idbKeys: Object.keys(await idb.allPhotos()).length,
    figures: document.querySelectorAll('figure').length,
    decoded: [...document.querySelectorAll('figure img')].filter((i) => i.naturalWidth > 0).length,
    placeholders: document.querySelectorAll('figure .animate-pulse').length,
    tab: localStorage.getItem('house:tab:gallery'),
  }
})
check('photo blobs survived in IndexedDB', decode.idbKeys === 6, JSON.stringify(decode))
check('every restored pin decodes', decode.decoded === 6, JSON.stringify(decode))

await browser.close()
console.log(`\n${fails.length === 0 ? 'ALL PASS' : `${fails.length} FAILURE(S)`}`)
for (const f of fails) console.log(` - ${f}`)
process.exit(fails.length === 0 ? 0 : 1)
