# InstaPerson

InstaPerson is a lightweight offline-first vocabulary trainer built with **React**, **TypeScript**, **Vite**, **Dexie (IndexedDB)**, and a simple **SM-2 spaced repetition** implementation. It lets you review words, track a daily streak, and manage sessions without requiring a backend.

## Features

- Spaced repetition scheduling (SM‑2 inspired) stored locally in IndexedDB
- Smart session word selection (due, new, and upcoming items)
- Fuzzy answer checking for lenient input matching
- Daily streak calculation and basic session logging
- Lightweight, fast build using Vite + SWC/ESBuild
- Fully offline – data persisted in the browser

## Tech Stack

| Layer      | Choice            |
|------------|-------------------|
| UI         | React + TypeScript|
| Build      | Vite              |
| Styling    | Tailwind CSS      |
| Storage    | Dexie (IndexedDB) |
| SRS Logic  | Custom SM-2       |

## Getting Started

### Prerequisites
- Node.js 18+ (recommended)
- npm (or pnpm / yarn)

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Open the printed local URL (usually http://localhost:5173).

### Build
```bash
npm run build
```
Production assets will appear in `dist/`.

### Preview Production Build
```bash
npm run preview
```

## Project Structure (Key Parts)
```
src/
  db/database.ts       # Dexie DB + schema helpers
  lib/srs.ts           # Spaced repetition logic (SM-2 adjustments)
  lib/fuzzy.ts         # Fuzzy answer evaluation
  features/dashboard/  # Dashboard view (streak + stats)
  features/session/    # Session review flow
  features/words/      # Word list (placeholder)
  features/stats/      # Statistics view (placeholder)
  data/starterWords.ts # Initial seed words loaded once
```

## Seeding
On first load, if the database is empty, starter words are imported with default review metadata.

## Spaced Repetition Basics
Each review updates:
- `ef` (easiness factor)
- `interval` (days until next review)
- `reps` / `lapses`
- `dueAt` (next review timestamp)

Correct answers use quality `5`; incorrect use quality `2` to reset repetition state.

## Contributing
Feel free to fork and open pull requests with improvements (UI, analytics, export/import, etc.).

### Potential Improvements
- Word import/export (CSV/JSON)
- Advanced statistics (retention curves)
- Tagging / categorization
- Dark mode
- Mobile layout tuning

## GitHub Repository Setup
After cloning or initializing locally:
```bash
git init
git add .
git commit -m "chore: initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If you use the GitHub CLI:
```bash
gh repo create <your-repo> --public --source . --remote origin --push
```

## License
Add your preferred license (e.g., MIT) here.

---
Made with focus on speed, clarity, and offline learning.
