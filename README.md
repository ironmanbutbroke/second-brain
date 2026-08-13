# 🕯️ The House — a second brain with rooms

A personal life tracker built as a house. Every part of your life gets its own room, and a
central Hall remembers the last thing you did in each one, tells you what matters today, and
holds a mirror up to how you're actually doing.

Runs entirely in your browser. No account, no server, no one else's database. Install it on your
iPad and it behaves like a real app — full screen, works offline.

## The rooms

Every room is split into **tabs** across the top — one page per thing, no endless scrolling.
The tab you were last on is remembered, so you come back to where you left.

| Room | Tabs |
|---|---|
| 🏠 **The Hall** | Every door with the last thing you did behind it, today/this week/this month, your pinned vibe photos, and **The Mirror** |
| 📚 **Study & Library** | **Desk** (session timer + log) · **Courses** (uni courses with textbook covers and lecture progress) · **Exams** (marks, percentages, lectures covered) · **Library** (list or table view with covers, authors, page counts) · **Rabbit Holes** (a honeycomb of things to go deep on) |
| 🏋️ **Gym Room** | **Course** (program session by session) · **Exercises** (an A/B/C split table with photos, sets × reps and working weights) · **Meals** (what you ate and when, by day) |
| 🛠️ **The Workshop** | **Projects** (status, progress, next action) · **Log** (work sessions) |
| ✅ **To-Do Room** | **Today** (by priority) · **Left behind** (unfinished from earlier days) |
| 🗓️ **Planning Room** | **Plans** (day / week / month) · **Habits** (streaks and success rates) |
| 🖼️ **Vibes Gallery** | **The wall** · **Pinned** — pictures of the life you want; pinned ones hang in the Hall |
| 🏆 **Trophy Room** | **Chasing** (goals with milestones and dates) · **Trophies** (what you've won) |
| 💼 **CV & Portfolio** | **CV** · **Portfolio** — with a clean print stylesheet → save as PDF |
| 🔔 **Utility Room** | **Reminders** (pills, subscriptions) · **Money** (monthly totals by category) |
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
reminders and money entries.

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
switching devices.

## Running it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
```

Built with Vite, React, TypeScript, Zustand and Tailwind. No backend.
