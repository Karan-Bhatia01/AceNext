import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { EASE } from '../../components/motion'

type Props = {
  open: boolean
  title: string
  meta: string
  toolbar?: ReactNode
  onClose: () => void
  children: ReactNode
}

/**
 * A centred window for previewing a document: title and details on the left, controls on the
 * right, the document below on a soft grey canvas. Escape or clicking outside closes it.
 */
export function PreviewModal({ open, title, meta, toolbar, onClose, children }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="relative flex h-[min(880px,92vh)] w-[min(1200px,100%)] flex-col overflow-hidden rounded-[28px] border border-line bg-bg shadow-[0_40px_100px_-30px_rgb(0_0_0/0.5)]"
          >
            <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line px-5 py-3.5 sm:px-7">
              <div className="flex min-w-0 flex-1 items-baseline gap-3">
                <h2 className="truncate text-[19px] font-bold tracking-[-0.02em]">{title}</h2>
                <p className="hidden truncate text-[13px] text-muted md:block">{meta}</p>
              </div>
              <div className="flex items-center gap-2">
                {toolbar}
                <button
                  ref={closeButton}
                  type="button"
                  onClick={onClose}
                  aria-label="Close preview"
                  className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-panel hover:text-fg"
                >
                  <X size={18} />
                </button>
              </div>
            </header>
            <div className="min-h-0 flex-1 bg-panel">{children}</div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  )
}
