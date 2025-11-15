import { useEffect, useMemo, useState } from 'react'
import { db } from '../../db/database'
import { calculateStreak } from '../../lib/streak'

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

type VocabularyEntry = {
  id: string
  english: string
  polish: string
}

const WEEKLY_TARGET = 5
const USER_KEY = 'instaPerson:userId'

const Dashboard = ({ onNavigate }: DashboardProps) => {
  const [stats, setStats] = useState<DashboardStats>({
    totalWords: 0,
    knownWords: 0,
    sessionsCompleted: 0,
    streak: 0,
    dueCount: 0,
    weeklyCount: 0,
  })
  const [userId, setUserId] = useState('')
  const [vocabulary, setVocabulary] = useState<VocabularyEntry[]>([])
  const [managerMode, setManagerMode] = useState<'none' | 'add' | 'edit'>('none')
  const [bulkInput, setBulkInput] = useState('')
  const [editBuffer, setEditBuffer] = useState<VocabularyEntry[]>([])

  const vocabStorageKey = useMemo(() => (userId ? `instaPerson:vocabulary:${userId}` : ''), [userId])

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

  useEffect(() => {
    let storedId = localStorage.getItem(USER_KEY)
    if (!storedId) {
      storedId = crypto.randomUUID()
      localStorage.setItem(USER_KEY, storedId)
    }
    setUserId(storedId)
    const vocabRaw = localStorage.getItem(`instaPerson:vocabulary:${storedId}`)
    if (vocabRaw) {
      try {
        setVocabulary(JSON.parse(vocabRaw))
      } catch {
        setVocabulary([])
      }
    }
  }, [])

  useEffect(() => {
    if (vocabStorageKey) {
      localStorage.setItem(vocabStorageKey, JSON.stringify(vocabulary))
    }
  }, [vocabStorageKey, vocabulary])

  const weeklyCompleted = Math.min(WEEKLY_TARGET, stats.weeklyCount)
  const remaining = Math.max(0, WEEKLY_TARGET - weeklyCompleted)

  const closeModal = () => {
    setManagerMode('none')
    setBulkInput('')
    setEditBuffer([])
  }

  const handleAddWords = () => {
    const lines = bulkInput.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const parsed: VocabularyEntry[] = []

    lines.forEach((line) => {
      const dashIndex = line.indexOf('-')
      if (dashIndex === -1) return
      const english = line.slice(0, dashIndex).trim()
      const polish = line.slice(dashIndex + 1).trim()
      if (english && polish) {
        parsed.push({ id: crypto.randomUUID(), english, polish })
      }
    })

    if (parsed.length) {
      setVocabulary((prev) => [...prev, ...parsed])
    }
    closeModal()
  }

  const handleEditSave = () => {
    setVocabulary(editBuffer)
    closeModal()
  }

  const handleDeleteEntry = (id: string) => {
    setEditBuffer((prev) => prev.filter((entry) => entry.id !== id))
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-head">
        <p className="dashboard-title">Panel ucznia</p>
        <div className="dashboard-tier">STANDARD</div>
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

      <button className="main-button" onClick={() => onNavigate('session')}>
        Dokończ sesję
      </button>

      <div className="vocab-card">
        <h3>Słownictwo</h3>
        <button className="vocab-btn" onClick={() => setManagerMode('add')}>
          Add new words
        </button>
        <button
          className="vocab-btn"
          onClick={() => {
            setEditBuffer(vocabulary)
            setManagerMode('edit')
          }}
        >
          Edit existing words
        </button>
      </div>

      {managerMode === 'add' && (
        <div className="modal">
          <div className="modal-content">
            <h4>Paste new words</h4>
            <textarea
              rows={12}
              style={{ width: '100%', borderRadius: 8, padding: 12, border: '1px solid #d0d0d0' }}
              placeholder="english_word - polish_definition"
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
            />
            <div className="modal-actions">
              <button className="vocab-btn" style={{ width: 'auto', padding: '0 18px' }} onClick={closeModal}>
                Cancel
              </button>
              <button className="vocab-btn" style={{ width: 'auto', padding: '0 18px' }} onClick={handleAddWords}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {managerMode === 'edit' && (
        <div className="modal">
          <div className="modal-content">
            <h4>Edit vocabulary</h4>
            {editBuffer.length === 0 ? (
              <p>No entries yet.</p>
            ) : (
              <div className="edit-list">
                {editBuffer.map((entry) => (
                  <div className="edit-row" key={entry.id}>
                    <input
                      value={entry.english}
                      onChange={(e) =>
                        setEditBuffer((prev) =>
                          prev.map((item) => (item.id === entry.id ? { ...item, english: e.target.value } : item)),
                        )
                      }
                    />
                    <input
                      value={entry.polish}
                      onChange={(e) =>
                        setEditBuffer((prev) =>
                          prev.map((item) => (item.id === entry.id ? { ...item, polish: e.target.value } : item)),
                        )
                      }
                    />
                    <button className="delete-btn" onClick={() => handleDeleteEntry(entry.id)}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button className="vocab-btn" style={{ width: 'auto', padding: '0 18px' }} onClick={closeModal}>
                Cancel
              </button>
              <button className="vocab-btn" style={{ width: 'auto', padding: '0 18px' }} onClick={handleEditSave}>
                Save changes
              </button>
            </div>
          </div>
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
