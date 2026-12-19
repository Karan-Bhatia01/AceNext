import { useEffect, useState } from 'react'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** "just now", "5 min ago", "3 h ago", "2 days ago", then a date. */
export function ago(iso: string | null): string {
  if (!iso) return 'Never'
  const passed = Date.now() - new Date(iso).getTime()
  if (passed < MINUTE) return 'Just now'
  if (passed < HOUR) return `${Math.floor(passed / MINUTE)} min ago`
  if (passed < DAY) return `${Math.floor(passed / HOUR)} h ago`
  if (passed < 7 * DAY) {
    const days = Math.floor(passed / DAY)
    return `${days} day${days > 1 ? 's' : ''} ago`
  }
  return shortDate(iso)
}

/** First letter in capitals, for labels that come from the database in lower case. */
export const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** The value, but only after it has stopped changing for a moment. Used so search waits for typing to pause. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}
