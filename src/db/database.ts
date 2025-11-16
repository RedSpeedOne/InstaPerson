import Dexie from 'dexie'
import type { Table } from 'dexie'

export interface WordEntry {
  id?: number
  term: string
  definition: string
  example: string
  answer: string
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

export async function addWord(entry: { term: string; definition: string; example?: string; answer?: string }) {
  const now = Date.now()
  return db.entries.add({
    term: entry.term.trim(),
    definition: entry.definition.trim(),
    example: entry.example?.trim() || '___',
    answer: entry.answer?.trim() || entry.term.trim(),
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
