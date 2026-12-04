import type { ReactNode } from 'react'
import type { Report, Scores } from '../lib/types'

export const SCORE_LABELS: Record<keyof Scores, string> = {
  relevance: 'Relevance',
  specificity: 'Specific detail',
  structure: 'Structure',
}

export function averageScores(report: Report): Scores | null {
  const scored = report.questions.flatMap((q) => (q.scores ? [q.scores] : []))
  if (!scored.length) return null
  const mean = (key: keyof Scores) => Math.round(scored.reduce((sum, s) => sum + s[key], 0) / scored.length)
  return { relevance: mean('relevance'), specificity: mean('specificity'), structure: mean('structure') }
}

/** Wraps the quoted phrases inside an answer in a highlight, wherever they appear word for word. */
export function highlightQuotes(text: string, quotes: string[]): ReactNode[] {
  const lower = text.toLowerCase()
  const marks = quotes
    .map((quote) => ({ start: lower.indexOf(quote.toLowerCase()), length: quote.length }))
    .filter((mark) => mark.start >= 0)
    .sort((a, b) => a.start - b.start)

  const parts: ReactNode[] = []
  let cursor = 0
  for (const { start, length } of marks) {
    if (start < cursor) continue // overlapping quote
    parts.push(text.slice(cursor, start))
    parts.push(
      <mark key={start} className="rounded bg-soft px-0.5 text-accent">{text.slice(start, start + length)}</mark>,
    )
    cursor = start + length
  }
  parts.push(text.slice(cursor))
  return parts
}
