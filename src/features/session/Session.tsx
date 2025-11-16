import { useEffect, useState, useCallback, useRef } from 'react'
import { selectSessionWords, calculateNextReview } from '../../lib/srs'
import { checkAnswer } from '../../lib/fuzzy'
import { getWords, updateWord, logSession, getSessions } from '../../db/database'
import type { WordEntry } from '../../db/database'
import { calculateStreak, getISODate } from '../../lib/streak'

type SessionProps = {
  onBack: () => void
}

type QueueItem = {
  word: WordEntry
  attemptCount: number
}

type AttemptResult = {
  entryId: number
  term: string
  userAnswer: string
  correctAnswer: string
  wasCorrect: boolean
  attemptNumber: number
}

const Session = ({ onBack }: SessionProps) => {
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [answer, setAnswer] = useState('')
  const [attempts, setAttempts] = useState<AttemptResult[]>([])
  const [feedback, setFeedback] = useState<{ correct: boolean; correctAnswer: string } | null>(null)
  const [finished, setFinished] = useState(false)
  const [loading, setLoading] = useState(true)
  const [startedAt] = useState<number>(Date.now())
  const [completedIds, setCompletedIds] = useState<Set<number>>(new Set())
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const loadWords = async () => {
      const allWords = await getWords()
      const sessionWords = selectSessionWords(allWords, 30)
      const initialQueue: QueueItem[] = sessionWords.map((word) => ({
        word,
        attemptCount: 0,
      }))
      setQueue(initialQueue)
      setLoading(false)
    }
    loadWords()
  }, [])

  useEffect(() => {
    if (feedback === null && inputRef.current) {
      inputRef.current.focus()
    }
  }, [feedback, queue])

  const finalizeSession = useCallback(async () => {
    setFinished(true)
    const correctFirst = attempts.filter((a) => a.wasCorrect && a.attemptNumber === 1).length
    const durationSec = Math.round((Date.now() - startedAt) / 1000)
    const baseLog = {
      date: getISODate(),
      items: attempts,
      correct: correctFirst,
      total: completedIds.size,
      durationSec,
      streakAfter: 0,
    }
    const previous = await getSessions('desc')
    const streakAfter = calculateStreak([baseLog, ...previous])
    await logSession({ ...baseLog, streakAfter })
  }, [attempts, startedAt, completedIds])

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (feedback !== null || queue.length === 0) return

    const currentItem = queue[0]
    const { word } = currentItem
    const userAnswer = answer.trim()
    const isCorrect = userAnswer ? checkAnswer(userAnswer, word.answer) : false

    const attemptResult: AttemptResult = {
      entryId: word.id ?? -1,
      term: word.term,
      userAnswer,
      correctAnswer: word.answer,
      wasCorrect: isCorrect,
      attemptNumber: currentItem.attemptCount + 1,
    }
    setAttempts((prev) => [...prev, attemptResult])

    setFeedback({
      correct: isCorrect,
      correctAnswer: word.answer,
    })

    if (isCorrect) {
      const nextData = calculateNextReview(word, 5)
      await updateWord(word.id!, nextData)
      setCompletedIds((prev) => new Set(prev).add(word.id!))
    } else {
      const nextData = calculateNextReview(word, 2)
      await updateWord(word.id!, nextData)
    }
  }

  const handleNext = () => {
    if (feedback === null) return
    const wasCorrect = feedback.correct
    const [currentItem, ...rest] = queue

    if (wasCorrect) {
      if (rest.length === 0) {
        finalizeSession()
      } else {
        setQueue(rest)
        setAnswer('')
        setFeedback(null)
      }
    } else {
      const requeueItem: QueueItem = {
        ...currentItem,
        attemptCount: currentItem.attemptCount + 1,
      }
      const insertPos = Math.min(rest.length, Math.floor(Math.random() * 3) + 2)
      const newQueue = [...rest.slice(0, insertPos), requeueItem, ...rest.slice(insertPos)]
      setQueue(newQueue)
      setAnswer('')
      setFeedback(null)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (feedback !== null) {
        handleNext()
      } else {
        handleSubmit()
      }
    }
  }

  if (loading) {
    return (
      <div className="panel text-center">
        <p>Loading session...</p>
      </div>
    )
  }

  if (queue.length === 0 && !finished) {
    return (
      <section className="panel text-center">
        <h2 className="text-3xl font-semibold">All words reviewed for now</h2>
        <p className="mt-3 text-graphite">You are fully caught up. Check back tomorrow for your next set of cards.</p>
        <button className="btn-secondary mt-6" onClick={onBack}>
          Back to Dashboard
        </button>
      </section>
    )
  }

  if (finished) {
    const correctFirstTry = attempts.filter((a) => a.wasCorrect && a.attemptNumber === 1).length
    const uniqueWords = completedIds.size
    return (
      <section className="panel space-y-6 text-center">
        <p className="text-sm uppercase tracking-[0.4em] text-graphite">Session Complete</p>
        <h2 className="text-4xl font-semibold">Great work!</h2>
        <p className="text-lg text-graphite">
          {correctFirstTry} / {uniqueWords} correct on first try.
        </p>
        <div className="glass-card text-left">
          <p className="text-sm uppercase tracking-[0.3em] text-graphite">Review</p>
          <p className="mt-2 text-sm text-graphite">Total attempts: {attempts.length}</p>
        </div>
        <button className="btn-primary justify-center" onClick={onBack}>
          Back to Dashboard
        </button>
      </section>
    )
  }

  const currentItem = queue[0]
  const word = currentItem.word
  const remaining = queue.length
  const totalUnique = completedIds.size + remaining

  return (
    <div className="session-page">
      <div className="session-wrap">
        <div className="session-top">
          <button className="session-back" onClick={onBack} aria-label="Wróć do panelu">
            ←
          </button>
          <div className="session-logo">
            InstaPerson · {totalUnique - remaining + 1}/{totalUnique} ({remaining} left)
          </div>
        </div>

        <p className="session-question">{formatSentence(word.example)}</p>
        {feedback && <div className="session-bubble">{feedback.correct ? '✓' : feedback.correctAnswer}</div>}
        <p className="session-translation">{word.definition}</p>
        {feedback && (
          <p className={`session-result ${feedback.correct ? 'session-result--ok' : 'session-result--bad'}`}>
            {feedback.correct ? 'Dobrze!' : 'Niepoprawnie'}
          </p>
        )}

        <form onSubmit={(e) => handleSubmit(e)}>
          <input
            ref={inputRef}
            className="session-answer"
            type="text"
            placeholder="Odpowiedź"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!!feedback}
          />
        </form>

        <button
          className="session-button"
          type="button"
          onClick={feedback !== null ? handleNext : () => handleSubmit()}
        >
          {feedback ? 'Następne' : 'Sprawdź'}
        </button>
      </div>
    </div>
  )
}

const formatSentence = (sentence: string) => {
  if (!sentence) return 'Provide an example with ___ to display here.'
  return sentence.includes('___') ? sentence.replace(/___/g, '________') : sentence
}

export default Session
