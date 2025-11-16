import { useEffect, useState } from 'react'
import { db } from '../../db/database'
import { calculateStreak } from '../../lib/streak'
import { useProfile } from '../../lib/profile'

type DashboardProps = {
  onNavigate: (view: 'session' | 'words' | 'stats') => void
}

type DashboardStats = {
  totalWords: number
  knownWords: number
  sessionsCompleted: number
  streak: number
  dueCount: number
  weeklyCount: number
}

const WEEKLY_TARGET = 5

const Dashboard = ({ onNavigate }: DashboardProps) => {
  const [stats, setStats] = useState<DashboardStats>({
    totalWords: 0,
    knownWords: 0,
    sessionsCompleted: 0,
    streak: 0,
    dueCount: 0,
    weeklyCount: 0,
  })
  const profile = useProfile()

  useEffect(() => {
    const loadStats = async () => {
      const words = await db.entries.toArray()
      const sessions = await db.sessions.orderBy('date').reverse().toArray()
      const now = Date.now()

      const due = words.filter((w) => w.dueAt <= now).length
      const known = words.filter((w) => w.reps > 0).length
      const streak = calculateStreak(sessions)
      const weeklyCount = sessions.filter((session) => new Date(session.date) >= startOfWeek()).length

      setStats({
        totalWords: words.length,
        knownWords: known,
        sessionsCompleted: sessions.length,
        streak,
        dueCount: due,
        weeklyCount,
      })
    }
    loadStats()
  }, [])

  const weeklyCompleted = Math.min(WEEKLY_TARGET, stats.weeklyCount)
  const remaining = Math.max(0, WEEKLY_TARGET - weeklyCompleted)

  const isDeckEmpty = stats.totalWords === 0

  return (
    <div className="dashboard-page">
      <div className="dashboard-head">
        <p className="dashboard-title">Panel ucznia</p>
        <div className="dashboard-tier">{profile ? profile.id.slice(0, 8).toUpperCase() : 'STANDARD'}</div>
      </div>

      <div className="dashboard-alerts">
        <p>Nie posiadasz konta Premium</p>
        <p>Nie posiadasz InstaPerson Plus</p>
      </div>

      <section className="weekly-card">
        <p className="weekly-title">Tygodniowe wyzwanie</p>
        <div className="weekly-dots">
          {Array.from({ length: WEEKLY_TARGET }).map((_, index) => (
            <span
              key={`dot-${index}`}
              className={`weekly-dot ${index < weeklyCompleted ? 'weekly-dot--active' : ''}`}
            />
          ))}
          <span className="weekly-diamond" />
        </div>
        <p className="weekly-note">
          {remaining === 0 ? 'Wyzwanie ukończone! Świetna robota.' : `Brakuje ${remaining} sesji do ukończenia!`}
        </p>
      </section>

      <section className="semester-card">
        <div className="semester-header">
          <span>Semestr Zimowy</span>
          <span className="semester-arrow">⌄</span>
        </div>
        <div className="semester-rows">
          <div className="semester-row">
            <span>Poznane słówka</span>
            <span>{stats.knownWords}</span>
          </div>
          <div className="semester-row">
            <span>Ukończone sesje</span>
            <span>{stats.sessionsCompleted}</span>
          </div>
          <div className="semester-row">
            <span>Seria tygodniowych wyzwań</span>
            <span>{stats.streak}</span>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          className="main-button flex-1"
          onClick={() => onNavigate(isDeckEmpty ? 'words' : 'session')}
        >
          {isDeckEmpty ? 'Add words to start' : 'Start sesji'}
        </button>
        <button
          className="btn-secondary h-[60px] justify-center px-8"
          onClick={() => onNavigate('words')}
        >
          Słownictwo
        </button>
      </div>

      {isDeckEmpty && (
        <div className="vocab-card">
          <h3>Twój zestaw jest pusty</h3>
          <p className="text-sm text-graphite">
            System załadował 30 słówek systemowych do nauki. Możesz włączać/wyłączać je w sesjach lub dodać własne
            słówka w zakładce Słownictwo.
          </p>
          <button className="vocab-btn" onClick={() => onNavigate('words')}>
            Przejdź do zarządzania słówkami
          </button>
        </div>
      )}
    </div>
  )
}

const startOfWeek = () => {
  const date = new Date()
  const day = date.getDay() === 0 ? 6 : date.getDay() - 1
  date.setDate(date.getDate() - day)
  date.setHours(0, 0, 0, 0)
  return date
}

export default Dashboard
