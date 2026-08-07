# 🕯️ The House — a second brain with rooms

A personal life tracker built as a house. Every part of your life gets its own room, and a
central Hall remembers the last thing you did in each one, tells you what matters today, and
holds a mirror up to how you're actually doing.

Runs entirely in your browser. No account, no server, no one else's database. Install it on your
iPad and it behaves like a real app — full screen, works offline.

## The rooms

| Room | What lives there |
|---|---|
| 🏠 **The Hall** | Every door, the last thing you did behind each one, today/this week/this month, your pinned vibe photos, and **The Mirror** |
| 📚 **Study & Library** | A session timer + log, a reading list (to-read → reading → done, with takeaways), and **rabbit holes** — topics you want to go deep on later |
| 🛠️ **The Workshop** | Projects with status, progress, notes and a next action; a work-session log |
| ✅ **To-Do Room** | Today's tasks by priority, plus anything left behind from earlier days |
| 🗓️ **Planning Room** | Daily / weekly / monthly plans, and a habit tracker with streaks and success rates |
| 🏋️ **Gym Room** | Your program tracked session by session, and a weight log with a progression line per exercise |
| 🖼️ **Vibes Gallery** | Pictures of the life you want. Pin favorites and they hang on the wall in the Hall |
| 🏆 **Trophy Room** | Future achievements with milestones and dates, a trophy wall, and a nudge drawn from your own goals |
| 💼 **CV & Portfolio** | A structured CV editor and portfolio, with a clean print stylesheet → save as PDF |
| 🔔 **Utility Room** | Pill and subscription reminders, and a money tracker with monthly totals by category |
| 🗝️ **Keys & Backups** | Your API key, backup export/import, install instructions |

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
