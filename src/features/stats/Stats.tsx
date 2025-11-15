import { useEffect, useState } from 'react'
import type { SessionLog, WordEntry } from '../../db/database'
import { getSessions, getWords } from '../../db/database'
import { calculateStreak } from '../../lib/streak'

interface StatsProps {
  onBack: () => void
}

type Insight = {
  totalWords: number
  mastered: number
  learning: number
  newWords: number
  dueToday: number
  totalSessions: number
  accuracy: number
  streak: number
  avgDuration: number
  recentSessions: Array<{ id: number; date: string; accuracy: number; correct: number; total: number }>
}

export default function Stats({ onBack }: StatsProps) {
  const [insights, setInsights] = useState<Insight | null>(null)

  useEffect(() => {
    const calculate = async () => {
      const [words, sessions] = await Promise.all([getWords(), getSessions('desc')])
      setInsights(buildInsights(words, sessions))
    }
    calculate()
  }, [])

  if (!insights) {
    return (
      <section className="panel text-center">
        <p>Crunching the numbers...</p>
      </section>
    )
  }

  return (
    <section className="panel space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-graphite">Insights</p>
          <h2 className="text-3xl font-semibold text-slate">Understand your progress</h2>
          <p className="mt-1 text-graphite">Dive into streaks, mastery levels, and answer accuracy.</p>
        </div>
        <button className="btn-secondary" onClick={onBack}>
          Back
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Metric label="Words in deck" value={insights.totalWords} />
        <Metric label="Due today" value={insights.dueToday} />
        <Metric label="Current streak" value={`${insights.streak} days`} />
        <Metric label="Mastered" value={insights.mastered} />
        <Metric label="Learning" value={insights.learning} />
        <Metric label="New words" value={insights.newWords} />
      </div>

      <div className="glass-card grid gap-8 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-graphite">Mastery mix</p>
          <div className="mt-4 space-y-4">
            <Progress label="Mastered" value={insights.mastered} total={insights.totalWords} color="#2997ff" />
            <Progress label="Learning" value={insights.learning} total={insights.totalWords} color="#ff7700" />
            <Progress label="New" value={insights.newWords} total={insights.totalWords} color="#c7ccd1" />
          </div>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-graphite">Session quality</p>
          <div className="mt-4 space-y-2">
            <p className="text-4xl font-semibold text-slate">{insights.accuracy.toFixed(0)}%</p>
            <p className="text-graphite">Lifetime accuracy across {insights.totalSessions} sessions.</p>
            <p className="text-sm text-graphite">Average session time: {formatDuration(insights.avgDuration)}</p>
          </div>
        </div>
      </div>

      <div className="glass-card">
        <p className="text-xs uppercase tracking-[0.4em] text-graphite">Recent Sessions</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-[#f0f0f4] text-sm">
            <thead className="text-left text-xs uppercase tracking-[0.3em] text-graphite">
              <tr>
                <th className="py-3 pr-6">Date</th>
                <th className="py-3 pr-6">Accuracy</th>
                <th className="py-3 pr-6">Correct</th>
                <th className="py-3 pr-6">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f5f7]">
              {insights.recentSessions.map((session) => (
                <tr key={session.id}>
                  <td className="py-3 pr-6">{session.date}</td>
                  <td className="py-3 pr-6">{session.accuracy}%</td>
                  <td className="py-3 pr-6">{session.correct}</td>
                  <td className="py-3 pr-6">{session.total}</td>
                </tr>
              ))}
              {insights.recentSessions.length === 0 && (
                <tr>
                  <td className="py-4 text-graphite" colSpan={4}>
                    No sessions logged yet. Start a session to generate stats.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

const Metric = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-3xl border border-[#ececf1] bg-white/70 p-5 shadow-sm">
    <p className="text-xs uppercase tracking-[0.35em] text-graphite">{label}</p>
    <p className="mt-2 text-2xl font-semibold text-slate">{value}</p>
  </div>
)

const Progress = ({
  label,
  value,
  total,
  color,
}: {
  label: string
  value: number
  total: number
  color: string
}) => {
  const percentage = total === 0 ? 0 : (value / total) * 100
  return (
    <div>
      <div className="flex items-center justify-between text-sm text-graphite">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-fog">
        <div className="h-full rounded-full" style={{ width: `${percentage}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}

const buildInsights = (words: WordEntry[], sessions: SessionLog[]): Insight => {
  const totalWords = words.length
  const mastered = words.filter((w) => w.reps >= 5).length
  const learning = words.filter((w) => w.reps > 0 && w.reps < 5).length
  const newWords = words.filter((w) => w.reps === 0).length
  const dueToday = words.filter((w) => w.dueAt <= Date.now()).length

  const totalSessions = sessions.length
  const totals = sessions.reduce(
    (acc, session) => {
      acc.correct += session.correct
      acc.total += session.total
      acc.duration += session.durationSec
      return acc
    },
    { correct: 0, total: 0, duration: 0 },
  )
  const accuracy = totals.total > 0 ? (totals.correct / totals.total) * 100 : 0
  const avgDuration = totalSessions > 0 ? totals.duration / totalSessions : 0

  const recentSessions = sessions.slice(0, 5).map((session) => ({
    id: session.id ?? Number(session.date.replaceAll('-', '')),
    date: new Date(session.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    accuracy: session.total > 0 ? Math.round((session.correct / session.total) * 100) : 0,
    correct: session.correct,
    total: session.total,
  }))

  return {
    totalWords,
    mastered,
    learning,
    newWords,
    dueToday,
    totalSessions,
    accuracy,
    streak: calculateStreak(sessions),
    avgDuration,
    recentSessions,
  }
}

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  if (mins === 0) return `${secs}s`
  return `${mins}m ${secs.toString().padStart(2, '0')}s`
}
