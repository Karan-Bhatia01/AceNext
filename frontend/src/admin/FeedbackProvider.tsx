import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, XCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EASE } from '../components/motion'
import { FeedbackContext, type ConfirmRequest, type Toast } from './useFeedback'
import { Button } from './ui'

const TOAST_MS = 3500

/** Toasts in the corner and a confirm dialog, replacing the browser's alert() and confirm(). */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [request, setRequest] = useState<(ConfirmRequest & { resolve: (ok: boolean) => void }) | null>(null)
  const nextId = useRef(0)
  const confirmButton = useRef<HTMLButtonElement>(null)

  const toast = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = ++nextId.current
    setToasts((list) => [...list, { id, text, tone }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), TOAST_MS)
  }, [])

  const confirm = useCallback(
    (next: ConfirmRequest) => new Promise<boolean>((resolve) => setRequest({ ...next, resolve })),
    [],
  )
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm])

  function answer(ok: boolean) {
    request?.resolve(ok)
    setRequest(null)
  }

  useEffect(() => {
    if (!request) return
    confirmButton.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        request.resolve(false)
        setRequest(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [request])

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <AnimatePresence>
        {request && (
          <motion.div
            key="confirm"
            className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => answer(false)}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-title"
              className="w-full max-w-sm rounded-2xl border border-line bg-raised p-6 shadow-2xl"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="confirm-title" className="text-[17px] font-semibold tracking-tight">
                {request.title}
              </h2>
              {request.text && <p className="mt-2 text-sm leading-relaxed text-muted">{request.text}</p>}
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => answer(false)}>
                  Cancel
                </Button>
                <Button ref={confirmButton} variant={request.danger ? 'danger' : 'primary'} onClick={() => answer(true)}>
                  {request.confirm ?? 'Confirm'}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex w-[min(360px,calc(100vw-32px))] flex-col gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.25, ease: EASE }}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className="flex items-start gap-2.5 rounded-xl border border-line bg-raised px-4 py-3 text-sm shadow-lg"
            >
              {t.tone === 'error' ? (
                <XCircle size={17} className="mt-px shrink-0 text-danger" />
              ) : (
                <CheckCircle2 size={17} className="mt-px shrink-0 text-emerald-500" />
              )}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </FeedbackContext.Provider>
  )
}
