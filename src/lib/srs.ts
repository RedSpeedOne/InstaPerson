import type { WordEntry } from '../db/database';
export function calculateNextReview(
  entry: WordEntry,
  quality: number // 0-5 (0=wrong, 5=perfect)
): Partial<WordEntry> {
  const now = Date.now();
  let { ef, interval, reps, lapses } = entry;

  // SM-2 algorithm
  if (quality >= 3) {
    // Correct answer
    if (reps === 0) {
      interval = 1;
    } else if (reps === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * ef);
    }
    reps += 1;
    ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  } else {
    // Wrong answer
    reps = 0;
    interval = 1;
    lapses += 1;
  }

  const dueAt = now + interval * 24 * 60 * 60 * 1000;

  return { ef, interval, reps, lapses, dueAt, lastReviewed: now };
}

export function selectSessionWords(
  allWords: WordEntry[],
  sessionSize: number = 30,
  newCap: number = 5
): WordEntry[] {
  const now = Date.now();
  
  // Filter to only active words (isActive = true)
  const activeWords = allWords.filter(w => w.isActive);
  
  // Due cards (overdue first)
  const due = activeWords
    .filter(w => w.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt);

  // New cards (never reviewed)
  const newCards = activeWords
    .filter(w => w.reps === 0 && w.dueAt > now)
    .slice(0, newCap);

  // Combine
  let session = [...due, ...newCards];

  // If still not enough, add upcoming cards
  if (session.length < sessionSize) {
    const upcoming = activeWords
      .filter(w => w.reps > 0 && w.dueAt > now)
      .sort((a, b) => a.dueAt - b.dueAt)
      .slice(0, sessionSize - session.length);
    session = [...session, ...upcoming];
  }

  const limited = session.slice(0, sessionSize);

  for (let i = limited.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [limited[i], limited[j]] = [limited[j], limited[i]];
  }

  return limited;
}
