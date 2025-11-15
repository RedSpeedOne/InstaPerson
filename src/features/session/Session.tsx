import { useEffect, useState, useCallback } from 'react'
import { selectSessionWords, calculateNextReview } from '../../lib/srs'
import { checkAnswer } from '../../lib/fuzzy'
import { getWords, updateWord, logSession, getSessions } from '../../db/database'
import type { WordEntry } from '../../db/database'
import { calculateStreak, getISODate } from '../../lib/streak'

type SessionProps = {
  onBack: () => void
}

type Result = {
  entryId: number
  term: string
  correct: boolean
  userAnswer: string
  correctAnswer: string
  timeMs: number
}

const Session = ({ onBack }: SessionProps) => {
  const [words, setWords] = useState<WordEntry[]>([])
  const [current, setCurrent] = useState(0)
  const [answer, setAnswer] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [feedback, setFeedback] = useState<Result | null>(null)
  const [finished, setFinished] = useState(false)
  const [loading, setLoading] = useState(true)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [questionStart, setQuestionStart] = useState<number | null>(null)

  useEffect(() => {
    const loadWords = async () => {
      const allWords = await getWords()
      const sessionWords = selectSessionWords(allWords, 30)
      setWords(sessionWords)
      setLoading(false)
      if (sessionWords.length) {
        const now = Date.now()
        setStartedAt(now)
        setQuestionStart(now)
      }
    }
    loadWords()
  }, [])

  const finalizeSession = useCallback(
    async (finalResults: Result[]) => {
      setFinished(true)
      const correct = finalResults.filter((r) => r.correct).length
      const durationSec = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0
      const baseLog = {
        date: getISODate(),
        items: finalResults,
        correct,
        total: finalResults.length,
        durationSec,
        streakAfter: 0,
      }
      const previous = await getSessions('desc')
      const streakAfter = calculateStreak([baseLog, ...previous])
      await logSession({ ...baseLog, streakAfter })
    },
    [startedAt],
  )

  const processResult = async (userAnswer: string, showFeedback: boolean) => {
    const word = words[current]
    if (!word) return

    const isCorrect = userAnswer ? checkAnswer(userAnswer, word.answer) : false
    const entry: Result = {
      entryId: word.id ?? -1,
      term: word.term,
      correct: isCorrect,
      userAnswer,
      correctAnswer: word.answer,
      timeMs: questionStart ? Date.now() - questionStart : 0,
    }

    const updatedResults = [...results, entry]
    setResults(updatedResults)

    const nextData = calculateNextReview(word, isCorrect ? 5 : 2)
    await updateWord(word.id!, nextData)

    if (updatedResults.length === words.length) {
      await finalizeSession(updatedResults)
      if (showFeedback) {
        setFeedback(entry)
      }
      return
    }

    if (showFeedback) {
      setFeedback(entry)
    } else {
      setFeedback(null)
      setAnswer('')
      setCurrent((prev) => prev + 1)
      setQuestionStart(Date.now())
    }
  }

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (feedback || !words[current]) return
    processResult(answer, true)
  }

  const handleSkip = () => {
    if (feedback || !words[current]) return
    processResult('', false)
  }

  const handleNext = () => {
    if (!feedback) return
    setFeedback(null)
    setAnswer('')
    setCurrent((prev) => prev + 1)
    setQuestionStart(Date.now())
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (feedback) {
      handleNext()
      return
    }
    if (!answer.trim()) {
      handleSkip()
      return
    }
    handleSubmit()
  }

  if (loading) {
    return (
      <div className="panel text-center">
        <p>Loading session...</p>
      </div>
    )
  }

  if (!words.length) {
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
    const correctCount = results.filter((r) => r.correct).length
    return (
      <section className="panel space-y-6 text-center">
        <p className="text-sm uppercase tracking-[0.4em] text-graphite">Session Complete</p>
        <h2 className="text-4xl font-semibold">Great work!</h2>
        <p className="text-lg text-graphite">
          {correctCount} / {results.length} answers were correct.
        </p>
        <div className="glass-card text-left">
          <p className="text-sm uppercase tracking-[0.3em] text-graphite">Review</p>
          <ul className="mt-4 space-y-2">
            {results.map((r, i) => (
              <li
                key={`${r.entryId}-${i}`}
                className={`flex flex-col rounded-2xl border px-4 py-3 ${
                  r.correct ? 'border-[#d3f3d5] bg-[#f6fff6]' : 'border-[#ffd4d4] bg-[#fff5f5]'
                }`}
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate">{r.term}</span>
                  <span className={r.correct ? 'text-green-600' : 'text-red-500'}>
                    {r.correct ? 'Correct' : 'Incorrect'}
                  </span>
                </div>
                {!r.correct && (
                  <p className="text-sm text-graphite">
                    You: {r.userAnswer || '--'} | Expected: <strong>{r.correctAnswer}</strong>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
        <button className="btn-primary justify-center" onClick={onBack}>
          Back to Dashboard
        </button>
      </section>
    )
  }

  const word = words[current]

  return (
    <div className="session-page">
      <div className="session-wrap">
        <div className="session-top">
          <button className="session-back" onClick={onBack} aria-label="Wróć do panelu">
            ←
          </button>
          <div className="session-logo">InstaPerson</div>
        </div>

        <p className="session-question">{formatSentence(word.example)}</p>
        {feedback && <div className="session-bubble">{feedback.correctAnswer}</div>}
        <p className="session-translation">{word.definition}</p>
        {feedback && (
          <p className={`session-result ${feedback.correct ? 'session-result--ok' : 'session-result--bad'}`}>
            {feedback.correct ? 'Dobrze!' : 'Niepoprawnie'}
          </p>
        )}

        <form onSubmit={(e) => handleSubmit(e)}>
          <input
            className="session-answer"
            type="text"
            placeholder="Odpowiedź"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            disabled={!!feedback}
          />
        </form>

        <button className="session-button" type="button" onClick={feedback ? handleNext : handleSubmit}>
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
