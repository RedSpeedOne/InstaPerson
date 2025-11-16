import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { WordEntry } from '../../db/database'
import { addWord, deleteWord, getWords, updateWord } from '../../db/database'

interface WordListProps {
  onBack: () => void
}

type FormState = {
  term: string
  definition: string
  example: string
}

const emptyForm: FormState = { term: '', definition: '', example: '' }

export default function WordList({ onBack }: WordListProps) {
  const [words, setWords] = useState<WordEntry[]>([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState<FormState>(emptyForm)
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [editing, setEditing] = useState<WordEntry | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<WordEntry | null>(null)
  const [bulkInput, setBulkInput] = useState('')
  const [importError, setImportError] = useState('')

  useEffect(() => {
    refreshWords()
  }, [])

  const refreshWords = async () => {
    const items = await getWords()
    setWords(items.sort((a, b) => a.term.localeCompare(b.term)))
  }

  const filtered = useMemo(() => {
    const needle = search.toLowerCase()
    return words.filter(
      (w) => w.term.toLowerCase().includes(needle) || w.definition.toLowerCase().includes(needle),
    )
  }, [words, search])

  const openAdd = () => {
    setForm(emptyForm)
    setShowAdd(true)
  }

  const openImport = () => {
    setBulkInput('')
    setImportError('')
    setShowImport(true)
  }

  const openEdit = (word: WordEntry) => {
    setEditing(word)
    setForm({
      term: word.term,
      definition: word.definition,
      example: word.example,
    })
  }

  const closeModals = () => {
    setShowAdd(false)
    setShowImport(false)
    setEditing(null)
    setConfirmDelete(null)
    setForm(emptyForm)
    setBulkInput('')
    setImportError('')
  }

  const handleSubmit = async () => {
    if (!form.term.trim() || !form.definition.trim()) return
    if (editing?.id) {
      await updateWord(editing.id, {
        term: form.term.trim(),
        definition: form.definition.trim(),
        example: form.example.trim() || '___',
        answer: form.term.trim(),
      })
    } else {
      await addWord({
        term: form.term.trim(),
        definition: form.definition.trim(),
        example: form.example.trim() || '___',
        answer: form.term.trim(),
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

  const parseBulkLines = (text: string) => {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)

    const entries: FormState[] = []

    lines.forEach((line) => {
      let parts = line.split('/').map((part) => part.trim())
      if (parts.length < 2) {
        parts = line.split('\t').map((part) => part.trim())
      }
      if (parts.length < 2) {
        const hyphenIndex = line.indexOf('-')
        if (hyphenIndex !== -1) {
          parts = [line.slice(0, hyphenIndex).trim(), line.slice(hyphenIndex + 1).trim()]
        }
      }
      if (parts.length >= 2) {
        const [term, definition, example] = parts
        entries.push({
          term,
          definition,
          example: example ?? '',
        })
      }
    })

    return entries
  }

  const handleImport = async () => {
    const entries = parseBulkLines(bulkInput)
    if (!entries.length) {
      setImportError('No valid lines found. Use "english/polish/example", "english\\tpolish", or "english - polish".')
      return
    }

    for (const entry of entries) {
      await addWord({
        term: entry.term,
        definition: entry.definition,
        example: entry.example || '___',
        answer: entry.term,
      })
    }

    await refreshWords()
    closeModals()
  }

  return (
    <section className="panel space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-graphite">Vocabulary</p>
          <h2 className="text-3xl font-semibold text-slate">Manage your deck</h2>
        </div>
        <button className="btn-secondary" onClick={onBack}>
          Back
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Search by English word or Polish meaning"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <button className="btn-primary h-[52px] w-full justify-center sm:w-auto sm:px-8" onClick={openAdd}>
            Add new word
          </button>
          <button
            className="btn-secondary h-[52px] w-full justify-center sm:w-auto sm:px-8"
            onClick={openImport}
          >
            Import list
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((word, index) => (
          <div
            key={word.id ?? word.term}
            className={`flex flex-col gap-2 rounded-2xl border px-4 py-3 text-slate ${
              index % 2 === 0 ? 'bg-white' : 'bg-[#f8f9fc]'
            } sm:flex-row sm:items-center sm:gap-4`}
          >
            <div className="flex-1">
              <p className="text-base font-semibold">{word.term}</p>
              <p className="text-sm text-graphite">{word.definition}</p>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-auto">
              <IconButton label="Edit" onClick={() => openEdit(word)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </IconButton>
              <IconButton label="Delete" variant="danger" onClick={() => setConfirmDelete(word)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                  <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                </svg>
              </IconButton>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#dfe2ea] bg-white/70 px-4 py-8 text-center text-graphite">
            No words match the current search.
          </div>
        )}
      </div>

      {(showAdd || editing) && (
        <Modal
          title={editing ? 'Edit word' : 'Add new word'}
          primaryLabel={editing ? 'Save changes' : 'Add word'}
          onPrimary={handleSubmit}
          onClose={closeModals}
        >
          <FormFields form={form} onChange={setForm} />
        </Modal>
      )}

      {showImport && (
        <Modal title="Import list" primaryLabel="Import" onPrimary={handleImport} onClose={closeModals}>
          <p className="text-sm text-graphite">
            Paste one entry per line using <code>english/polish/example</code>. You can also use tab-separated
            (<code>{'english \t polish \t example'}</code>) or hyphen (<code>english - polish</code>) formats.
          </p>
          <textarea
            className="mt-3 h-48 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            value={bulkInput}
            onChange={(e) => setBulkInput(e.target.value)}
            placeholder={'cat / kot / A cat says meow'}
          />
          {importError && <p className="text-sm text-red-500">{importError}</p>}
        </Modal>
      )}

      {confirmDelete && (
        <Modal
          title="Remove this word?"
          primaryLabel="Delete"
          danger
          onPrimary={handleDelete}
          onClose={closeModals}
        >
          <p className="text-sm text-graphite">
            {`"${confirmDelete.term}" will be removed from your deck. This action cannot be undone.`}
          </p>
        </Modal>
      )}
    </section>
  )
}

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
    className={`flex h-10 w-10 items-center justify-center rounded-full border ${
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
    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-panel">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-lg font-semibold text-slate">{title}</p>
        <button onClick={onClose} className="text-sm text-graphite">
          Close
        </button>
      </div>
      <div className="space-y-4">{children}</div>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-secondary" onClick={onClose}>
          Cancel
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

const FormFields = ({ form, onChange }: { form: FormState; onChange: (form: FormState) => void }) => (
  <>
    <label className="text-sm text-graphite">
      English term
      <input
        type="text"
        value={form.term}
        onChange={(e) => onChange({ ...form, term: e.target.value })}
        className="mt-1 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
      />
    </label>
    <label className="text-sm text-graphite">
      Polish meaning
      <input
        type="text"
        value={form.definition}
        onChange={(e) => onChange({ ...form, definition: e.target.value })}
        className="mt-1 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
      />
    </label>
    <label className="text-sm text-graphite">
      Example sentence (use ___ for blank)
      <textarea
        value={form.example}
        onChange={(e) => onChange({ ...form, example: e.target.value })}
        rows={3}
        className="mt-1 w-full rounded-2xl border border-[#dfe3eb] px-4 py-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
      />
    </label>
  </>
)
