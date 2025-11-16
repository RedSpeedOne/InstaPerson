import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { WordEntry } from '../../db/database'
import { addWord, deleteWord, getWords, updateWord } from '../../db/database'

interface WordListProps {
  onBack: () => void
}

type FormState = {
  term: string
  displayForm: string
  useBaseForm: boolean
  definition: string
  sentenceTemplate: string
}

const emptyForm: FormState = {
  term: '',
  displayForm: '',
  useBaseForm: true,
  definition: '',
  sentenceTemplate: '',
}

type FilterType = 'all' | 'system' | 'yours'

export default function WordList({ onBack }: WordListProps) {
  const [words, setWords] = useState<WordEntry[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [form, setForm] = useState<FormState>(emptyForm)
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<WordEntry | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<WordEntry | null>(null)
  const [preview, setPreview] = useState<WordEntry | null>(null)

  useEffect(() => {
    refreshWords()
  }, [])

  const refreshWords = async () => {
    const items = await getWords()
    setWords(items.sort((a, b) => a.term.localeCompare(b.term)))
  }

  const stats = useMemo(() => {
    const systemCount = words.filter((w) => w.isSystemWord).length
    const yoursCount = words.filter((w) => !w.isSystemWord).length
    const activeCount = words.filter((w) => w.isActive).length
    return { systemCount, yoursCount, activeCount, total: words.length }
  }, [words])

  const filtered = useMemo(() => {
    const needle = search.toLowerCase()
    let result = words.filter(
      (w) => w.term.toLowerCase().includes(needle) || w.definition.toLowerCase().includes(needle),
    )

    if (filter === 'system') {
      result = result.filter((w) => w.isSystemWord)
    } else if (filter === 'yours') {
      result = result.filter((w) => !w.isSystemWord)
    }

    return result
  }, [words, search, filter])

  const openAdd = () => {
    setForm(emptyForm)
    setShowAdd(true)
  }

  const openEdit = (word: WordEntry) => {
    setEditing(word)
    setForm({
      term: word.term,
      displayForm: word.displayForm,
      useBaseForm: word.displayForm === word.term,
      definition: word.definition,
      sentenceTemplate: word.sentenceTemplate,
    })
  }

  const openPreview = (word: WordEntry) => {
    setPreview(word)
  }

  const copyToMine = async (word: WordEntry) => {
    await addWord({
      term: word.term,
      displayForm: word.displayForm,
      definition: word.definition,
      sentenceTemplate: word.sentenceTemplate,
      isSystemWord: false,
    })
    await refreshWords()
    setPreview(null)
  }

  const closeModals = () => {
    setShowAdd(false)
    setEditing(null)
    setConfirmDelete(null)
    setPreview(null)
    setForm(emptyForm)
  }

  const validateForm = (): string | null => {
    if (!form.term.trim()) return 'Wpisz słówko w formie podstawowej'
    if (!form.definition.trim()) return 'Wpisz tłumaczenie po polsku'
    if (!form.sentenceTemplate.trim()) return 'Wpisz zdanie przykładowe'

    const hashCount = (form.sentenceTemplate.match(/#/g) || []).length
    if (hashCount !== 1) return 'Zdanie musi zawierać dokładnie jeden znak #'

    if (!form.useBaseForm && !form.displayForm.trim()) {
      return 'Wpisz formę w zdaniu lub zaznacz "Użyj tej samej co podstawowa"'
    }

    return null
  }

  const handleSubmit = async () => {
    const error = validateForm()
    if (error) {
      alert(error)
      return
    }

    const displayForm = form.useBaseForm ? form.term.trim() : form.displayForm.trim()

    if (editing?.id) {
      await updateWord(editing.id, {
        term: form.term.trim(),
        displayForm,
        definition: form.definition.trim(),
        sentenceTemplate: form.sentenceTemplate.trim(),
      })
    } else {
      await addWord({
        term: form.term.trim(),
        displayForm,
        definition: form.definition.trim(),
        sentenceTemplate: form.sentenceTemplate.trim(),
        isSystemWord: false,
      })
    }
    await refreshWords()
    closeModals()
  }

  const handleDelete = async () => {
    if (confirmDelete?.id) {
      await deleteWord(confirmDelete.id)
      await refreshWords()
      closeModals()
    }
  }

  const toggleActive = async (word: WordEntry) => {
    if (word.id) {
      await updateWord(word.id, { isActive: !word.isActive })
      await refreshWords()
    }
  }

  return (
    <section className="panel space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-graphite">Słownictwo</p>
          <h2 className="text-3xl font-semibold text-slate">Zarządzanie słówkami</h2>
          <p className="mt-1 text-sm text-graphite">
            Tutaj zarządzasz słówkami używanymi w sesjach. Widzisz słówka systemowe (wbudowane) oraz swoje własne.
          </p>
        </div>
        <button className="btn-secondary" onClick={onBack}>
          Wróć
        </button>
      </div>

      <div className="flex items-center justify-between">
        <button className="btn-primary h-[52px] justify-center px-8" onClick={openAdd}>
          Dodaj nowe słówko
        </button>
        <div className="text-sm text-graphite">
          Systemowe: <span className="font-semibold text-slate">{stats.systemCount}</span> | Twoje:{' '}
          <span className="font-semibold text-slate">{stats.yoursCount}</span> | Aktywne w sesjach:{' '}
          <span className="font-semibold text-slate">{stats.activeCount}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Szukaj (angielski lub polski)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
        <div className="flex gap-2">
          <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
            Wszystkie
          </FilterButton>
          <FilterButton active={filter === 'system'} onClick={() => setFilter('system')}>
            Systemowe
          </FilterButton>
          <FilterButton active={filter === 'yours'} onClick={() => setFilter('yours')}>
            Twoje
          </FilterButton>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-[#dfe3eb] text-left text-sm uppercase tracking-wider text-graphite">
              <th className="px-3 py-2">Sesje</th>
              <th className="px-3 py-2">Typ</th>
              <th className="px-3 py-2">Słówko (EN)</th>
              <th className="px-3 py-2">Znaczenie (PL)</th>
              <th className="px-3 py-2">Zdanie przykładowe</th>
              <th className="px-3 py-2 text-right">Akcje</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((word) => (
              <tr
                key={word.id ?? word.term}
                className={`border-b border-[#dfe3eb] ${word.isSystemWord ? 'bg-[#f8f9fc]' : 'bg-white'}`}
              >
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={word.isActive}
                    onChange={() => toggleActive(word)}
                    className="h-5 w-5 cursor-pointer accent-accent"
                    title="Używaj w sesjach"
                  />
                </td>
                <td className="px-3 py-3">
                  <span
                    className={`inline-block rounded px-2 py-1 text-xs font-semibold ${
                      word.isSystemWord ? 'bg-gray-200 text-gray-600' : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {word.isSystemWord ? 'S' : 'U'}
                  </span>
                </td>
                <td className="px-3 py-3 font-semibold text-slate">{word.term}</td>
                <td className="px-3 py-3 text-graphite">{word.definition}</td>
                <td className="px-3 py-3 text-sm text-graphite">
                  {word.sentenceTemplate.replace('#', '_____')}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-end gap-2">
                    {word.isSystemWord ? (
                      <>
                        <TextButton onClick={() => openPreview(word)}>Podgląd</TextButton>
                        <TextButton onClick={() => copyToMine(word)}>Skopiuj do moich</TextButton>
                      </>
                    ) : (
                      <>
                        <IconButton label="Edytuj" onClick={() => openEdit(word)}>
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
                          </svg>
                        </IconButton>
                        <IconButton label="Usuń" variant="danger" onClick={() => setConfirmDelete(word)}>
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                            <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                          </svg>
                        </IconButton>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-graphite">
                  Brak słówek spełniających kryteria wyszukiwania.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(showAdd || editing) && (
        <Modal
          title={editing ? 'Edytuj słówko' : 'Dodaj nowe słówko'}
          primaryLabel={editing ? 'Zapisz zmiany' : 'Dodaj słówko'}
          onPrimary={handleSubmit}
          onClose={closeModals}
        >
          <FormFields form={form} onChange={setForm} />
        </Modal>
      )}

      {preview && (
        <Modal title="Podgląd słówka" primaryLabel="Zamknij" onPrimary={closeModals} onClose={closeModals}>
          <PreviewContent word={preview} />
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Usunąć to słówko?" primaryLabel="Usuń" danger onPrimary={handleDelete} onClose={closeModals}>
          <p className="text-sm text-graphite">
            {`"${confirmDelete.term}" zostanie usunięte z Twojej bazy. Nie będzie już używane w sesjach.`}
          </p>
        </Modal>
      )}
    </section>
  )
}

const FilterButton = ({
  active,
  children,
  onClick,
}: {
  active: boolean
  children: ReactNode
  onClick: () => void
}) => (
  <button
    onClick={onClick}
    className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
      active ? 'bg-accent text-white' : 'bg-gray-100 text-graphite hover:bg-gray-200'
    }`}
  >
    {children}
  </button>
)

const TextButton = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <button onClick={onClick} className="text-sm text-accent hover:underline">
    {children}
  </button>
)

const IconButton = ({
  children,
  label,
  onClick,
  variant = 'default',
}: {
  children: ReactNode
  label: string
  onClick: () => void
  variant?: 'default' | 'danger'
}) => (
  <button
    onClick={onClick}
    className={`flex h-9 w-9 items-center justify-center rounded-full border ${
      variant === 'danger'
        ? 'border-[#ffd6d6] text-red-500 hover:bg-[#fff1f1]'
        : 'border-[#dfe2ea] text-slate hover:border-accent'
    }`}
    aria-label={label}
  >
    {children}
  </button>
)

const Modal = ({
  title,
  children,
  primaryLabel,
  onPrimary,
  onClose,
  danger,
}: {
  title: string
  children: ReactNode
  primaryLabel: string
  onPrimary: () => void
  onClose: () => void
  danger?: boolean
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-panel">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-lg font-semibold text-slate">{title}</p>
        <button onClick={onClose} className="text-sm text-graphite hover:text-slate">
          Zamknij
        </button>
      </div>
      <div className="space-y-4">{children}</div>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-secondary" onClick={onClose}>
          Anuluj
        </button>
        <button
          className={`btn-primary justify-center px-6 ${danger ? '!bg-[#ff3b30] !shadow-none hover:opacity-90' : ''}`}
          onClick={onPrimary}
        >
          {primaryLabel}
        </button>
      </div>
    </div>
  </div>
)

const FormFields = ({ form, onChange }: { form: FormState; onChange: (form: FormState) => void }) => {
  const displayFormValue = form.useBaseForm ? form.term : form.displayForm
  const previewQuestion = form.sentenceTemplate ? form.sentenceTemplate.replace('#', '_____') : ''
  const previewAnswer = displayFormValue || '(wpisz formę słowa)'

  return (
    <>
      <label className="block text-sm text-graphite">
        Słówko – forma podstawowa (EN)
        <input
          type="text"
          value={form.term}
          onChange={(e) => onChange({ ...form, term: e.target.value })}
          className="mt-1 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          placeholder="np. run"
        />
        <span className="mt-1 text-xs text-graphite">
          Forma słownikowa. W sesji możesz używać innej formy (np. running) – ustawisz ją niżej.
        </span>
      </label>

      <label className="block text-sm text-graphite">
        Znaczenie po polsku
        <input
          type="text"
          value={form.definition}
          onChange={(e) => onChange({ ...form, definition: e.target.value })}
          className="mt-1 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          placeholder="np. biegać"
        />
      </label>

      <div className="block text-sm text-graphite">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.useBaseForm}
            onChange={(e) => onChange({ ...form, useBaseForm: e.target.checked })}
            className="h-5 w-5 accent-accent"
          />
          Użyj tej samej formy co podstawowa
        </label>
        {!form.useBaseForm && (
          <input
            type="text"
            value={form.displayForm}
            onChange={(e) => onChange({ ...form, displayForm: e.target.value })}
            className="mt-2 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            placeholder="np. running"
          />
        )}
      </div>

      <label className="block text-sm text-graphite">
        Zdanie przykładowe (EN) z # w miejscu słowa
        <textarea
          value={form.sentenceTemplate}
          onChange={(e) => onChange({ ...form, sentenceTemplate: e.target.value })}
          rows={3}
          className="mt-1 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          placeholder="np. He is # in the park."
        />
        <span className="mt-1 text-xs text-graphite">
          Wpisz całe zdanie po angielsku i użyj znaku # dokładnie w tym miejscu, gdzie ma się pojawić brakujące
          słowo.
        </span>
      </label>

      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-4">
        <p className="mb-2 font-semibold text-slate">Podgląd, jak to zobaczysz w sesji</p>
        <div className="space-y-2 text-sm">
          <div>
            <span className="text-graphite">Pytanie w sesji:</span>
            <p className="text-slate">{previewQuestion || '(wpisz zdanie z #)'}</p>
          </div>
          <div>
            <span className="text-graphite">Poprawna odpowiedź:</span>
            <p className="font-semibold text-slate">{previewAnswer}</p>
          </div>
        </div>
        <p className="mt-2 text-xs text-graphite">To jest dokładnie to, co zobaczysz w trakcie sesji.</p>
      </div>
    </>
  )
}

const PreviewContent = ({ word }: { word: WordEntry }) => (
  <div className="space-y-3 text-sm">
    <div>
      <span className="text-graphite">Forma podstawowa:</span>
      <p className="font-semibold text-slate">{word.term}</p>
    </div>
    <div>
      <span className="text-graphite">Forma w zdaniu:</span>
      <p className="font-semibold text-slate">{word.displayForm}</p>
    </div>
    <div>
      <span className="text-graphite">Znaczenie:</span>
      <p className="text-slate">{word.definition}</p>
    </div>
    <div>
      <span className="text-graphite">Zdanie:</span>
      <p className="text-slate">{word.sentenceTemplate.replace('#', '_____')}</p>
    </div>
    <div className="rounded-lg border border-accent/30 bg-accent/5 p-3">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-graphite">W sesji zobaczysz:</p>
      <p className="text-slate">{word.sentenceTemplate.replace('#', '_____')}</p>
      <p className="mt-2 text-xs text-graphite">
        Poprawna odpowiedź: <span className="font-semibold text-slate">{word.displayForm}</span>
      </p>
    </div>
  </div>
)
