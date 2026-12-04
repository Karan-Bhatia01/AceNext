import { formatDate } from '../lib/format'
import type { InterviewSummary, Scores } from '../lib/types'

export const DIMENSION_LABEL: Record<keyof Scores, string> = {
  relevance: 'Relevance',
  specificity: 'Specific detail',
  structure: 'Structure',
}

export const STATUS_LABEL: Record<InterviewSummary['status'], string> = {
  ready: 'Ready',
  live: 'In progress',
  completed: 'Completed',
}

/** Completed interviews, the average score, and the weakest dimension to focus on next. */
export function practiceInsights(interviews: InterviewSummary[]): {
  completed: number
  average: number | null
  focus: keyof Scores | null
} {
  const completed = interviews.filter((i) => i.status === 'completed').length
  const scored = interviews.filter((i) => i.overall !== null && i.scores)
  if (!scored.length) return { completed, average: null, focus: null }

  const average = Math.round((scored.reduce((sum, i) => sum + i.overall!, 0) / scored.length) * 10) / 10
  const dimensions = Object.keys(DIMENSION_LABEL) as (keyof Scores)[]
  const meanOf = (key: keyof Scores) => scored.reduce((sum, i) => sum + i.scores![key], 0) / scored.length
  const focus = dimensions.reduce((lowest, key) => (meanOf(key) < meanOf(lowest) ? key : lowest))
  return { completed, average, focus }
}

/** Where a history row goes: the report once it's done, otherwise the interview's page. */
export function interviewLink(interview: InterviewSummary): string {
  return interview.status === 'completed' ? `/app/interviews/${interview.id}/report` : `/app/interviews/${interview.id}`
}

export function interviewDetails(interview: InterviewSummary): string {
  const { kind, duration_minutes, mode } = interview.settings
  return `${formatDate(interview.created_at)}, ${duration_minutes} min ${kind}, ${mode === 'voice' ? 'spoken' : 'typed'}`
}

export type StatusFilter = 'all' | InterviewSummary['status']
export type KindFilter = 'all' | InterviewSummary['settings']['kind']

/** Narrows the history by search text (role or company), status and interview type. */
export function filterInterviews(
  interviews: InterviewSummary[],
  search: string,
  status: StatusFilter,
  kind: KindFilter,
): InterviewSummary[] {
  const needle = search.trim().toLowerCase()
  return interviews.filter(
    (i) =>
      (status === 'all' || i.status === status) &&
      (kind === 'all' || i.settings.kind === kind) &&
      (!needle || `${i.role ?? ''} ${i.company ?? ''}`.toLowerCase().includes(needle)),
  )
}
