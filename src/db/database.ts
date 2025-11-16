import Dexie from 'dexie'
import type { Table } from 'dexie'

export interface WordEntry {
  id?: number
  term: string // base form (e.g., "run")
  displayForm: string // form used in sentence (e.g., "running")
  definition: string // Polish translation
  sentenceTemplate: string // sentence with # placeholder (e.g., "He is # in the park.")
  example: string // legacy field, keep for backward compatibility
  answer: string // legacy field, keep for backward compatibility
  isSystemWord: boolean // true = system word (from code), false = user word
  isActive: boolean // true = used in sessions, false = excluded from sessions
  createdAt: number
  ef: number
  interval: number
  reps: number
  lapses: number
  dueAt: number
  lastReviewed?: number
}

export interface SessionLog {
  id?: number
  date: string
  items: { entryId: number; term: string; userAnswer: string; correctAnswer: string; wasCorrect: boolean }[]
  correct: number
  total: number
  durationSec: number
  streakAfter: number
}

export class InstapersonDB extends Dexie {
  entries!: Table<WordEntry, number>
  sessions!: Table<SessionLog, number>

  constructor() {
    super('instaperson')
    this.version(1).stores({
      entries: '++id, term, dueAt, createdAt',
      sessions: '++id, date',
    })
    this.version(2).stores({
      entries: '++id, term, dueAt, createdAt, isActive, isSystemWord',
      sessions: '++id, date',
    }).upgrade(async (trans) => {
      // Migrate existing words to new schema
      await trans.table('entries').toCollection().modify((word: WordEntry) => {
        word.displayForm = word.displayForm || word.answer || word.term
        word.sentenceTemplate = word.sentenceTemplate || word.example || `# means ${word.definition}.`
        word.isSystemWord = word.isSystemWord ?? false
        word.isActive = word.isActive ?? true
      })
    })
  }
}

export const db = new InstapersonDB()

// Utility helpers used across features
export async function getWords(): Promise<WordEntry[]> {
  return db.entries.toArray()
}

export async function updateWord(id: number, data: Partial<WordEntry>): Promise<void> {
  await db.entries.update(id, data)
}

export async function addWord(entry: {
  term: string
  displayForm?: string
  definition: string
  sentenceTemplate?: string
  example?: string
  answer?: string
  isSystemWord?: boolean
}) {
  const now = Date.now()
  const displayForm = entry.displayForm?.trim() || entry.term.trim()
  const sentenceTemplate = entry.sentenceTemplate?.trim() || `# means ${entry.definition.trim()}.`
  
  return db.entries.add({
    term: entry.term.trim(),
    displayForm,
    definition: entry.definition.trim(),
    sentenceTemplate,
    example: entry.example?.trim() || sentenceTemplate.replace('#', '___'),
    answer: entry.answer?.trim() || displayForm,
    isSystemWord: entry.isSystemWord ?? false,
    isActive: true, // new words are active by default
    createdAt: now,
    ef: 2.5,
    interval: 0,
    reps: 0,
    lapses: 0,
    dueAt: now,
  })
}

export async function deleteWord(id: number) {
  await db.entries.delete(id)
}

export async function logSession(entry: Omit<SessionLog, 'id'>): Promise<number> {
  return db.sessions.add(entry)
}

export async function getSessions(order: 'asc' | 'desc' = 'desc'): Promise<SessionLog[]> {
  const collection = db.sessions.orderBy('date')
  const rows = order === 'asc' ? await collection.toArray() : await collection.reverse().toArray()
  return rows
}

export async function getTodaySession(): Promise<SessionLog | undefined> {
  const today = new Date()
  const iso = `${today.getFullYear()}-${`${today.getMonth() + 1}`.padStart(2, '0')}-${`${today.getDate()}`.padStart(
    2,
    '0',
  )}`
  return db.sessions.where('date').equals(iso).first()
}
