# 🕷️ The House — a second brain with rooms

A personal life tracker built as a house. Every part of your life gets its own room, and a
central Hall remembers the last thing you did in each one, tells you what matters today, and
holds a mirror up to how you're actually doing.

Runs entirely in your browser. No account, no server, no one else's database. Install it on your
iPad and it behaves like a real app — full screen, works offline.

## Getting things in: one line

The Hall opens with a single input. Type, and it tells you where the thing is about to land
before you commit — Enter files it in the right room. No key needed; it's pure pattern matching,
instant and offline.

| You type | Where it goes |
|---|---|
| `spent 12 lunch` · `-12 taxi` | Money → expense |
| `earned 50 freelance` · `+50` | Money → income |
| `bench 70` · `bench 70kg 3x8` | Gym → sets that exercise's working weight |
| `45m anatomy` · `studied 45 min pharm` | Study → session |
| `lunch: rice, chicken` · `ate eggs, toast` | Gym → meal |
| a habit's name | Planning → ticks it for today |
| `remind me to take iron daily` | Utility → reminder |
| `? renal clearance` | Study → rabbit hole |
| `card Pharm: warfarin antidote / vitamin K` | Diagnostics → flashcard |
| `case 34F chest pain` | Diagnostics → case file |
| `tomorrow call the clinic` | To-Do → tomorrow |
| anything else | To-Do → today |

Guessed wrong? Undo is one tap.

## Search everything

The search button in the Hall (or **⌘/Ctrl + K**) looks across every room at once — tasks, plans,
habits, sessions, books, rabbit holes, courses, exams, cases, flashcards, drugs, projects, lifts,
meals, goals, photos, reminders, money. Results are grouped by room, and tapping one lands you in
that room **on the right tab**.

## The rooms

Every room is split into **tabs** across the top — one page per thing, no endless scrolling.
The tab you were last on is remembered, so you come back to where you left.

| Room | Tabs |
|---|---|
| 🏠 **The Hall** | Quick capture, the daily ritual, every door with the last thing you did behind it, today/this week/this month, the momentum wall, your pinned vibe photos, and **The Mirror** |
| 📚 **Study & Library** | **Desk** (session timer + log, minutes-per-day chart) · **Courses** (uni courses with textbook covers and lecture progress) · **Exams** (marks, percentages, lectures covered) · **Library** (list or table view with covers, authors, page counts) · **Rabbit Holes** (a honeycomb of things to go deep on) |
| 🩺 **Diagnostics** | **Case Files** (ranked differentials, ruled in/out with your reasoning) · **Flashcards** (spaced repetition) · **Drugs** (your own reference) |
| 🏋️ **Gym Room** | **Course** (program session by session) · **Exercises** (an A/B/C split table with photos, sets × reps and working weights) · **Meals** (what you ate and when, by day) |
| 🛠️ **The Workshop** | **Projects** (status, progress, next action) · **Log** (work sessions) |
| ✅ **To-Do Room** | **Today** (by priority) · **Left behind** (unfinished from earlier days) |
| 🗓️ **Planning Room** | **Plans** (day / week / month) · **Habits** (streaks and success rates) |
| 🖼️ **Vibes Gallery** | **Pins** (a masonry board — nothing gets cropped square) · **Boards** (your tags, with cover collages) · **On the hall wall** |
| 🏆 **Trophy Room** | **Chasing** (goals with milestones and dates) · **Trophies** (what you've won) |
| 💼 **CV & Portfolio** | **CV** · **Portfolio** — with a clean print stylesheet → save as PDF |
| 🔔 **Utility Room** | **Reminders** (pills, subscriptions) · **Money** (monthly totals, six-month in-vs-out chart, by category — in dinar, dollars, euro and more) |
| 🗝️ **Keys & Backups** | Your API key, backup export/import, install instructions |

### Nothing is ever stuck

Every single thing you log can be deleted — a task, a lift, a meal, a photo, a habit, a `$50`
you typed by mistake. Delete buttons are always visible (no hovering, which doesn't exist on a
touch screen), and every delete drops an **Undo** bar at the bottom for a few seconds.

### The exercise table

The Exercises tab splits your training into **A** (chest · triceps · shoulders), **B** (legs ·
abs) and **C** (back · biceps) — rename them to whatever your split actually is. Each exercise
carries a photo, sets × reps, and a working weight with −/+ buttons. Bumping the weight also
writes it to your lift history, so the progression line for that exercise updates as you go.

### Rabbit holes

A honeycomb of hexagons, sized and coloured by how big the hole is: **red** for the big,
important ones, **amber** for good-to-know, **teal** for small curiosities. Tap one to rename it,
recolour it, mark it explored, or delete it.

## The daily ritual

The Hall changes with the clock. In the **morning** it asks for three things — not ten, three —
suggesting them from your open tasks, then puts your habits one tap away. In the **evening** it
shows what the house actually recorded that day, asks you to tick what really got done, takes one
honest line of reflection and tomorrow's first move. Reflections feed the Mirror and the
concierge, so they can quote you back to yourself.

## The momentum wall

Eighteen weeks of days, each square tinted by the room you used most that day, with your current
run of lit days, your longest ever, and this week against last. It's built from the activity log
that was already being written — it just puts it where you can see it.

## Diagnostics 🩺

A room for studying medicine, behind a frosted glass door in the Hall with your name etched on it.

- **Case Files** — the whiteboard. Presenting complaint, a patient one-liner, findings, then a
  **ranked differential list** where each entry gets ruled in or out *with your reasoning*. Tests
  ordered, final diagnosis, and what you'd do differently. Closed cases collapse to one line and
  reopen when you want them.
- **Flashcards** — Leitner boxes 1–5 at 1/2/4/8/16-day intervals. Get one right and it moves up a
  box and comes back later; miss it and it drops to box 1 and comes back tomorrow. **Cards due
  today show up in the Hall and on the app icon's badge.**
- **Drugs & Conditions** — your own reference: class, mechanism, indications, key adverse effects,
  notes. Searchable from anywhere.

## Spider-sense 🕷️

The webs in the Hall's corners stay quiet almost all the time. When something is genuinely late —
an overdue task, a reminder due now, flashcards past due, a streak about to break tonight, a goal
deadline inside three days — they pulse red and a line tells you how many things need you, each
one tappable straight to the room. The same count goes on the home-screen badge, so the icon, the
webs and the Hall always agree. If nothing is wrong, the house is silent, which is what makes the
pulse worth anything.

## The Mirror

The analysis corner in the Hall. It works in two layers:

**Always on, no API key needed** — habit streaks and success rates, study time this week vs last,
projects stalled without a next action, subscriptions as a share of your spending, goals with
deadlines closing in, and rooms you haven't opened in a while.

**With a key** — a written weekly review from Claude that names what's working, what's slipping
and why, and two concrete moves for the week. It also asks you review questions about things
you've been trying ("keep it, shrink it, or drop it?") and remembers your answers.

## The concierge 🕯️

The candle button in the corner opens a chat with Claude, which is given a live snapshot of every
room. It can answer honestly about how you're doing — and it can actually *do* things:

> "remind me to take my vitamin D every morning" → creates the reminder
> "I did 40 minutes of Arabic" → logs the study session
> "add a goal to run 10k by June" → puts it in the Trophy Room

It can add tasks, habits, plans, rabbit holes, readings, study sessions, projects, lifts, goals,
reminders, money entries, flashcards, case files and drug references.

## Setting it up

### 1. Put it online (once)

Push to `main`, then in the repo: **Settings → Pages → Source: GitHub Actions**. The included
workflow builds and deploys on every push. Your site appears at
`https://<your-username>.github.io/second-brain/`.

### 2. Install it on your iPad

Open that URL in Safari → **Share** → **Add to Home Screen**. Launch it from the home screen
and it runs full-screen and offline.

> Installing matters for more than looks: Safari can clear storage for sites you haven't visited
> in a while, but installed web apps are exempt. Install it, and back up now and then.

### 3. Wake up the concierge

Get a key from [console.anthropic.com](https://console.anthropic.com/settings/keys), then paste
it into the **Keys & Backups** room. It's stored only in your browser and goes nowhere except
directly to Anthropic when you talk to the concierge.

## Your data

Everything lives on your device — structured data in `localStorage`, photos in IndexedDB. Nothing
is uploaded anywhere.

That means **backups are on you**. The Keys & Backups room exports the whole house — every room
plus your photos — as one JSON file, and imports it back. Do it occasionally, especially before
switching devices. If it's been more than three weeks, the Hall quietly says so.

## Running it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
```

Built with Vite, React, TypeScript, Zustand and Tailwind. No backend.

### Scripts

```bash
node scripts/make-icon.mjs      # regenerate the app icon SVG (web geometry is computed)
node scripts/render-icons.mjs   # rasterise it to 192 / 512 / 180 px
node scripts/verify.mjs         # end-to-end pass — run `npm run dev` first
node scripts/verify2.mjs        # gallery masonry + backup round-trip
```
