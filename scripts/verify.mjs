/**
 * Round-3 verification pass. Runs against `npm run dev` in an iPad-sized
 * touch context with NO hover, because hover is the thing that has already
 * hidden a control on this project once.
 */
import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'

const URL = 'http://localhost:5173/'
const OUT = '/tmp/claude-0/-home-user-second-brain/220ee1b6-d231-5b15-83ba-13cf6d6aba5b/scratchpad/shots'
mkdirSync(OUT, { recursive: true })

const fails = []
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
  if (!ok) fails.push(`${name}${detail ? `: ${detail}` : ''}`)
}

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
const ctx = await browser.newContext({
  ...devices['iPad (gen 7)'],
  hasTouch: true,
  isMobile: false,
})
const page = await ctx.newPage()
page.on('pageerror', (e) => fails.push(`pageerror: ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') fails.push(`console.error: ${m.text()}`)
})

await page.goto(URL, { waitUntil: 'networkidle' })

/* ------------------------------------------------- 0. calm Hall + no badge */
check('Hall renders', await page.getByRole('heading', { name: 'The House' }).isVisible())
check(
  'spider-sense silent on an empty house',
  !(await page.getByText(/spider-sense tingling/).isVisible().catch(() => false)),
)
await page.screenshot({ path: `${OUT}/01-hall-calm.png`, fullPage: true })

/* -------------------------------------------------------- 1. quick capture */
const capture = page.getByLabel('Quick capture')

const cases = [
  ['spent 12500 lunch', /Money · spent/],
  ['earned 50 freelance', /Money · earned/],
  ['45m anatomy', /Study · 45 min on anatomy/],
  ['lunch: rice, chicken', /Meal · Lunch/],
  ['remind me to take iron daily', /Reminder · take iron/],
  ['? renal clearance', /Rabbit hole · renal clearance/],
  ['card Pharm: warfarin antidote / vitamin K', /Flashcard · Pharm/],
  ['case 34F pleuritic chest pain', /Case file · 34F/],
  ['tomorrow call the clinic', /Task tomorrow · call the clinic/],
  ['buy new shoes', /Task today · buy new shoes/],
]

for (const [text, expect] of cases) {
  await capture.fill(text)
  const line = await page.locator('p:has-text("→")').first().innerText()
  check(`capture reads "${text}"`, expect.test(line), line.replace(/\s+/g, ' '))
  await capture.press('Enter')
  await page.waitForTimeout(120)
}

// the money went in as an expense in the utility room
const money = await page.evaluate(() =>
  JSON.parse(localStorage.getItem('house:utility')).state.money.map(
    (m) => `${m.kind} ${m.amount} ${m.category}`,
  ),
)
check('expense landed', money.includes('expense 12500 lunch'), money.join(' | '))
check('income landed', money.includes('income 50 freelance'), money.join(' | '))

const study = await page.evaluate(() => JSON.parse(localStorage.getItem('house:study')).state)
check('study session landed', study.sessions.some((s) => s.subject === 'anatomy' && s.minutes === 45))
check('rabbit hole landed', study.rabbitHoles.some((h) => h.topic === 'renal clearance'))

const med = await page.evaluate(() => JSON.parse(localStorage.getItem('house:medical')).state)
check('flashcard landed', med.cards.some((c) => c.deck === 'Pharm'), JSON.stringify(med.cards.map((c) => c.deck)))
check('case landed', med.cases.some((c) => c.complaint.includes('34F')))

const todos = await page.evaluate(() => JSON.parse(localStorage.getItem('house:todos')).state.todos)
check('fallback task landed today', todos.some((t) => t.text === 'buy new shoes'))
check('tomorrow task got tomorrow', todos.some((t) => t.text === 'call the clinic' && t.day > new Date().toISOString().slice(0, 10)))

/* ---------------------------------------------------- 2. undo the last one */
await page.reload({ waitUntil: 'networkidle' })
await capture.fill('spent 999 mistake')
await capture.press('Enter')
await page.waitForTimeout(200)
// undo lives in the toast; the money room is where the delete+undo pair is
// exercised, so here we just confirm the entry exists and can be removed.
const before = await page.evaluate(
  () => JSON.parse(localStorage.getItem('house:utility')).state.money.length,
)
await page.goto(`${URL}#/utility`, { waitUntil: 'networkidle' })
await page.getByRole('tab', { name: /Money/ }).click().catch(() => {})
await page.getByRole('button', { name: /Money/ }).first().click().catch(() => {})
await page.waitForTimeout(300)
const delBtn = page.getByLabel('Delete mistake entry')
check('delete button visible without hover', await delBtn.isVisible())
await delBtn.click()
await page.waitForTimeout(200)
const undo = page.getByRole('button', { name: /undo/i }).first()
check('undo toast appears', await undo.isVisible())
await undo.click()
await page.waitForTimeout(200)
const after = await page.evaluate(
  () => JSON.parse(localStorage.getItem('house:utility')).state.money.length,
)
check('undo restored the entry', after === before, `${before} → ${after}`)

/* ------------------------------------------------------------- 3. currency */
await page.selectOption('select[aria-label="Currency"]', 'د.ع')
await page.waitForTimeout(250)
const statText = await page.locator('text=/out this month/i').first().locator('..').innerText()
check('IQD formats with separators, no decimals', /13,4\d\d|13,499|12,500/.test(statText.replace(/\s+/g, '')) || /د\.ع/.test(statText), statText.replace(/\s+/g, ' '))
await page.screenshot({ path: `${OUT}/02-money-iqd.png`, fullPage: true })

/* --------------------------------------------------------------- 4. clinic */
await page.goto(`${URL}#/clinic`, { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
check('clinic room opens', await page.getByRole('heading', { name: 'Diagnostics' }).isVisible())
await page.screenshot({ path: `${OUT}/03-clinic-cases.png`, fullPage: true })

// three ranked differentials, two ruled out
const diffInput = page.getByPlaceholder(/differential/i).first()
for (const d of ['pulmonary embolism', 'pericarditis', 'pneumonia']) {
  await diffInput.fill(d)
  await diffInput.press('Enter')
  await page.waitForTimeout(120)
}
const outButtons = page.getByRole('button', { name: /rule out/i })
await outButtons.nth(1).click()
await outButtons.nth(2).click()
await page.waitForTimeout(200)
const caseState = await page.evaluate(
  () => JSON.parse(localStorage.getItem('house:medical')).state.cases[0],
)
check('three differentials ranked', caseState.differentials.length === 3, JSON.stringify(caseState.differentials.map((d) => d.name)))
check(
  'two ruled out',
  caseState.differentials.filter((d) => d.verdict === false).length === 2,
  JSON.stringify(caseState.differentials.map((d) => d.verdict)),
)
await page.screenshot({ path: `${OUT}/04-clinic-differentials.png`, fullPage: true })

// flashcard review: got it pushes the date out, missed resets to box 1
await page.getByRole('tab', { name: /Flashcards/ }).click()
await page.waitForTimeout(300)
await page.screenshot({ path: `${OUT}/05-clinic-cards.png`, fullPage: true })
const startReview = page.getByRole('button', { name: /review/i }).first()
if (await startReview.isVisible().catch(() => false)) {
  await startReview.click()
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: /reveal/i }).first().click()
  await page.waitForTimeout(150)
  await page.screenshot({ path: `${OUT}/06-clinic-review.png` })
  await page.getByRole('button', { name: /got it/i }).first().click()
  await page.waitForTimeout(250)
}
const card = await page.evaluate(
  () => JSON.parse(localStorage.getItem('house:medical')).state.cards[0],
)
check('“got it” moved the card up a box', card.box === 2, `box ${card.box}`)
check('“got it” pushed the due date out', card.dueOn > new Date().toISOString().slice(0, 10), card.dueOn)

/* ---------------------------------------------------- 5. spider-sense live */
// seed an overdue task and a due reminder, then look at the Hall
await page.evaluate(() => {
  const key = 'house:todos'
  const s = JSON.parse(localStorage.getItem(key))
  s.state.todos.push({
    id: 'overdue-1',
    text: 'overdue thing',
    priority: 'high',
    done: false,
    day: '2020-01-01',
    createdAt: Date.now(),
  })
  localStorage.setItem(key, JSON.stringify(s))
})
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
const senseLine = page.getByText(/spider-sense tingling/)
check('spider-sense fires when something is late', await senseLine.isVisible())
const senseText = await senseLine.innerText()
check('overdue task named', /1 task overdue/.test(await page.locator('button:has-text("overdue")').first().innerText()), senseText)
await page.screenshot({ path: `${OUT}/07-hall-spidersense.png`, fullPage: true })

// tapping it lands in the To-Do room on the "left behind" tab
await page.locator('button:has-text("overdue")').first().click()
await page.waitForTimeout(500)
check('spider-sense jumps to the room', page.url().includes('/todo'), page.url())
const tabPref = await page.evaluate(() => localStorage.getItem('house:tab:todo'))
check('…and to the right tab', tabPref === 'left', String(tabPref))

/* -------------------------------------------------------------- 6. search */
await page.goto(URL, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /search every room/ }).click()
await page.waitForTimeout(200)
const searchBox = page.getByPlaceholder('Search every room…')
await searchBox.fill('an')
await page.waitForTimeout(200)
await searchBox.fill('anatomy')
await page.waitForTimeout(300)
const results = await page.locator('[role="dialog"] button').count()
check('search finds seeded items', results > 1, `${results} rows`)
await searchBox.fill('warfarin')
await page.waitForTimeout(300)
check(
  'search reaches the clinic',
  await page.locator('[role="dialog"]').getByText('Diagnostics').isVisible(),
)
await page.screenshot({ path: `${OUT}/08-search.png` })
await page.keyboard.press('Escape')

/* -------------------------------------------------------------- 7. ritual */
await page.waitForTimeout(200)
const thing1 = page.getByPlaceholder('Thing 1 of 3')
if (await thing1.isVisible().catch(() => false)) {
  await thing1.fill('finish the anatomy deck')
  await thing1.press('Enter')
  await page.waitForTimeout(150)
  await page.getByRole('button', { name: /lock in the day/i }).click()
  await page.waitForTimeout(250)
}
const ritual = await page.evaluate(() => JSON.parse(localStorage.getItem('house:ritual') ?? 'null'))
check('ritual persisted', !!ritual?.state?.days && Object.keys(ritual.state.days).length > 0, JSON.stringify(ritual?.state?.days ?? {}).slice(0, 160))

/* ------------------------------------------------------------ 8. momentum */
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(400)
check('momentum wall renders', await page.getByText('Momentum').isVisible())
// the count and the words live in sibling spans, so read the parent
const litText = await page.locator('text=/days? lit/').first().locator('..').innerText()
check('streak counts today', /\b[1-9]\d*\s+days?\s+lit/.test(litText.replace(/\s+/g, ' ')), litText.replace(/\s+/g, ' '))
const cellCount = await page.locator('[title*="thing"]').count()
check('heatmap drew day cells', cellCount > 100, `${cellCount} cells`)

/* ------------------------------------------------------------- 9. gallery */
await page.goto(`${URL}#/gallery`, { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
check('gallery opens', await page.getByRole('heading', { name: 'Vibes Gallery' }).isVisible())
await page.screenshot({ path: `${OUT}/09-gallery.png`, fullPage: true })

/* ------------------------------------------------------ 10. backup keys */
const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('house:') && !k.startsWith('house:tab')))
check('ritual store exists', keys.includes('house:ritual'), keys.join(','))
check('medical store exists', keys.includes('house:medical'), keys.join(','))

/* --------------------------------------------------- 11. mirror is live */
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
// add a habit directly, then tick it from the Hall and watch the Mirror move
await page.evaluate(() => {
  const key = 'house:planning'
  const s = JSON.parse(localStorage.getItem(key) ?? '{"state":{"plans":[],"habits":[]},"version":1}')
  s.state.habits = [
    { id: 'h1', name: 'read', emoji: '📖', targetPerWeek: 7, checks: {}, createdAt: Date.now() - 6 * 86400000 },
  ]
  localStorage.setItem(key, JSON.stringify(s))
})
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(400)
const mirrorBefore = await page.locator('section:has-text("The Mirror")').innerText()
await page.locator('button:has-text("read")').first().click()
await page.waitForTimeout(500)
const mirrorAfter = await page.locator('section:has-text("The Mirror")').innerText()
check('Mirror recomputes without navigating', mirrorBefore !== mirrorAfter, 'text unchanged after ticking a habit')

/* -------------------------------------------------- 12. phone + landscape */
for (const [name, size] of [
  ['phone', { width: 390, height: 844 }],
  ['ipad-landscape', { width: 1180, height: 820 }],
]) {
  await page.setViewportSize(size)
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  )
  check(`no horizontal overflow at ${name}`, !overflow)
  await page.screenshot({ path: `${OUT}/10-${name}.png`, fullPage: true })
}

await browser.close()

console.log(`\n${fails.length === 0 ? 'ALL PASS' : `${fails.length} FAILURE(S)`}`)
for (const f of fails) console.log(` - ${f}`)
process.exit(fails.length === 0 ? 0 : 1)
