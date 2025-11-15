import React, { useEffect, useMemo, useState } from 'react'
import Dashboard from './features/dashboard/Dashboard'
import Session from './features/session/Session'
import WordList from './features/words/WordList'
import Stats from './features/stats/Stats'
import { db } from './db/database'
import { starterWords } from './data/starterWords'

type View = 'dashboard' | 'session' | 'words' | 'stats'

const App: React.FC = () => {
  const [view, setView] = useState<View>('dashboard')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initialize = async () => {
      const count = await db.entries.count()
      if (count === 0) {
        const now = Date.now()
        await db.entries.bulkAdd(
          starterWords.map((w) => ({
            ...w,
            createdAt: now,
            ef: 2.5,
            interval: 0,
            reps: 0,
            lapses: 0,
            dueAt: now,
          })),
        )
      }
      setLoading(false)
    }
    initialize()
  }, [])

  const activeView = useMemo(() => {
    switch (view) {
      case 'dashboard':
        return <Dashboard onNavigate={setView} />
      case 'session':
        return <Session onBack={() => setView('dashboard')} />
      case 'words':
        return <WordList onBack={() => setView('dashboard')} />
      case 'stats':
        return <Stats onBack={() => setView('dashboard')} />
      default:
        return null
    }
  }, [view])

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-fog text-slate">
        <div className="mb-6 h-16 w-16 animate-spin rounded-full border-2 border-border border-t-accent" />
        <p className="text-sm uppercase tracking-[0.3em] text-graphite">Preparing your deck</p>
      </div>
    )
  }

  return (
    <div className="panel-root">
      {activeView}
    </div>
  )
}

export default App
