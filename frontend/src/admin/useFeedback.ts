import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { errorMessage } from '../lib/api'

export type Toast = { id: number; tone: 'success' | 'error'; text: string }
export type ConfirmRequest = { title: string; text?: string; confirm?: string; danger?: boolean }

type Feedback = {
  toast: (text: string, tone?: Toast['tone']) => void
  confirm: (request: ConfirmRequest) => Promise<boolean>
}

export const FeedbackContext = createContext<Feedback>({
  toast: () => {},
  confirm: async () => false,
})

export const useFeedback = () => useContext(FeedbackContext)

/**
 * Runs admin actions. Each action has a key (usually a row id), so only that row shows
 * as busy while it runs, and the result appears as a toast instead of far up the page.
 */
export function useTask() {
  const { toast } = useFeedback()
  const running = useRef(new Set<string>()) // checked synchronously, so a double click can't slip in
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set())

  const run = useCallback(
    async (key: string, task: () => Promise<unknown>, success?: string) => {
      if (running.current.has(key)) return false
      running.current.add(key)
      setBusy(new Set(running.current))
      try {
        await task()
        if (success) toast(success)
        return true
      } catch (e) {
        toast(errorMessage(e), 'error')
        return false
      } finally {
        running.current.delete(key)
        setBusy(new Set(running.current))
      }
    },
    [toast],
  )

  return { run, isBusy: (key: string) => busy.has(key) }
}
