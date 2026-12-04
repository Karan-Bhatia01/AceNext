import { AnimatePresence, motion } from 'framer-motion'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'

/** A delete button that asks "Delete?" in place before doing anything. */
export function DeleteButton({ label, onDelete }: { label: string; onDelete: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    try {
      await onDelete()
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {confirming ? (
        <motion.span key="confirm" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1">
          <button type="button" onClick={confirm} disabled={busy} className="rounded-full bg-danger px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
            {busy ? 'Deleting…' : 'Delete'}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="rounded-full px-3 py-1.5 text-sm text-muted hover:text-fg">Cancel</button>
        </motion.span>
      ) : (
        <motion.button
          key="ask"
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setConfirming(true)}
          aria-label={label}
          className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-panel hover:text-danger"
        >
          <Trash2 size={16} />
        </motion.button>
      )}
    </AnimatePresence>
  )
}
