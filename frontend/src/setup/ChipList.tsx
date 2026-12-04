import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'

/** Editable list of short items (skills). Enter or comma adds one; the cross removes it. */
export function ChipList({ label, items, onChange }: { label: string; items: string[]; onChange: (items: string[]) => void }) {
  const [draft, setDraft] = useState('')

  function add() {
    const item = draft.trim().replace(/,$/, '')
    if (item && !items.some((existing) => existing.toLowerCase() === item.toLowerCase())) onChange([...items, item])
    setDraft('')
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      add()
    } else if (event.key === 'Backspace' && !draft && items.length) {
      onChange(items.slice(0, -1))
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-bg p-2.5 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-soft">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.span
              key={item}
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.18 }}
              className="flex items-center gap-1.5 rounded-full bg-panel py-1.5 pr-1.5 pl-3 text-sm"
            >
              {item}
              <button type="button" onClick={() => onChange(items.filter((i) => i !== item))} aria-label={`Remove ${item}`} className="flex size-5 items-center justify-center rounded-full text-muted hover:bg-line hover:text-fg">
                <X size={12} />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey}
          onBlur={add}
          aria-label={`Add to ${label}`}
          placeholder={items.length ? 'Add more…' : 'Type and press Enter'}
          className="min-w-32 flex-1 bg-transparent px-2 py-1.5 text-sm placeholder:text-muted focus:outline-none"
        />
      </div>
    </div>
  )
}
