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
  lib/profile.ts       # User profile with UUID generation
  features/dashboard/  # Dashboard view (streak + stats)
  features/session/    # Session review flow with queue-based requeue logic
  features/words/      # Vocabulary manager (system + user words)
  features/stats/      # Statistics view
  data/systemWords.ts  # System vocabulary (loaded on first run)
```

## Vocabulary System

InstaPerson features a dual vocabulary system:

### System Words
- **30 pre-defined words** loaded automatically on first app initialization
- Marked as `isSystemWord: true` in the database
- Cannot be edited from UI (preserve base definitions)
- Users can copy system words to their own collection for customization
- Located in `src/data/systemWords.ts`

### User Words
- Added manually through the "Słownictwo" (Vocabulary) manager
- Fully editable and deletable
- Support custom sentence templates with `#` placeholder

### Adding System Words

To expand the system vocabulary, edit `src/data/systemWords.ts`:

```typescript
export const systemWords: SystemWord[] = [
  {
    term: 'run',              // Base form (dictionary form)
    displayForm: 'running',   // Form used in sentence
    definition: 'biegać',     // Polish translation
    sentenceTemplate: 'He is # in the park.',  // Sentence with # placeholder
  },
  // Add your new words here...
]
```

**Steps:**
1. Open `src/data/systemWords.ts` in your code editor
2. Add new entries following the format above
3. Use `#` as placeholder in `sentenceTemplate` where the word appears
4. Save the file
5. Refresh the app (system words are loaded only once on first run)
6. **To reload system words:** Clear browser data (IndexedDB) or use dev tools

**Important:**
- Each `sentenceTemplate` must contain exactly one `#` character
- `displayForm` can be different from `term` (e.g., "running" vs "run")
- System words cannot be edited from UI - edits must be done in the code file

## Word Model

Each word entry includes:
- `term` - base form (e.g., "run")
- `displayForm` - form used in sentence (e.g., "running")
- `definition` - Polish translation
- `sentenceTemplate` - English sentence with `#` placeholder
- `isSystemWord` - `true` for system words, `false` for user words
- `isActive` - checkbox in UI to include/exclude from sessions
- SRS metadata: `ef`, `interval`, `reps`, `lapses`, `dueAt`, `lastReviewed`

## Session Mechanics

InstaPerson uses an **InstaLing-inspired queue system**:

### Requeue Logic
- Wrong or blank answers **stay in the current session**
- Failed words are requeued randomly **2-5 positions ahead** in the queue
- Session ends only when **all words are answered correctly once**
- No skipping - you must get each word right to complete the session

### Keyboard Navigation
- **Enter** submits your answer
- **Enter** (after feedback) advances to next word
- No mouse required during sessions

### Progress Display
- Shows `X/Y (Z left)` in header
- X = current position, Y = total unique words, Z = remaining in queue

## Spaced Repetition (SM-2)

Each review updates:
- `ef` (easiness factor)
- `interval` (days until next review)
- `reps` / `lapses`
- `dueAt` (next review timestamp)

Correct answers use quality `5`; incorrect use quality `2` to reset repetition state.

**Session Selection:**
- Only words with `isActive: true` are included
- Prioritizes due/overdue words
- Includes up to 5 new words per session
- Fills remaining slots with upcoming reviews

## Vocabulary Management Features

### Filter and Search
- **All** - shows both system and user words
- **System** - shows only pre-defined words
- **Yours** - shows only your custom words
- Search by English term or Polish meaning

### Active/Inactive Toggle
- Each word has a checkbox "Używaj w sesjach"
- Unchecked words are excluded from session selection
- Useful for temporarily disabling words without deleting

### Statistics Display
Shows real-time counts:
- **Systemowe** - count of system words
- **Twoje** - count of user words  
- **Aktywne w sesjach** - count of words enabled for review

### Actions
**For system words:**
- **Podgląd** (Preview) - read-only view
- **Skopiuj do moich** (Copy to Mine) - duplicates as user word for editing

**For user words:**
- **Edytuj** (Edit) - modify all fields
- **Usuń** (Delete) - remove permanently

## Contributing
Feel free to fork and open pull requests with improvements (UI, analytics, export/import, etc.).

### Potential Improvements
- Bulk word import from CSV/JSON
- Advanced statistics (retention curves, difficulty analysis)
- Tagging / categorization system
- Dark mode
- Mobile layout optimization
- Audio pronunciation support
- Image support for visual learners
- Export/backup vocabulary to file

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
