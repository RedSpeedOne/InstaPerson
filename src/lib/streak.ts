import type { SessionLog } from '../db/database'

const DAY_MS = 24 * 60 * 60 * 1000

const toStartOfDay = (value: string | number | Date): Date => {
  if (typeof value === 'string') {
    const [year, month, day] = value.split('-').map(Number)
    const parsed = new Date(year, (month ?? 1) - 1, day ?? 1)
    parsed.setHours(0, 0, 0, 0)
    return parsed
  }

  const normalized = new Date(value)
  normalized.setHours(0, 0, 0, 0)
  return normalized
}

export const getISODate = (date = new Date()): string => {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const isToday = (dateString: string): boolean => {
  return toStartOfDay(dateString).getTime() === toStartOfDay(Date.now()).getTime()
}

export const calculateStreak = (sessions: SessionLog[]): number => {
  if (!sessions.length) return 0

  const sorted = [...sessions].sort(
    (a, b) => toStartOfDay(b.date).getTime() - toStartOfDay(a.date).getTime(),
  )

  let streak = 0
  let checkpoint = toStartOfDay(Date.now())
  const countedDays = new Set<number>()

  for (const session of sorted) {
    const sessionDay = toStartOfDay(session.date).getTime()
    if (countedDays.has(sessionDay)) continue

    const diffDays = Math.round((checkpoint.getTime() - sessionDay) / DAY_MS)
    if (diffDays === 0 || diffDays === 1) {
      streak += 1
      checkpoint = new Date(sessionDay)
      countedDays.add(sessionDay)
    } else if (diffDays > 1) {
      break
    }
  }

  return streak
}
