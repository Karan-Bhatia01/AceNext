import { formatDate } from '../lib/format'
import type { InterviewSummary } from '../lib/types'

export const STATUS_LABEL: Record<InterviewSummary['status'], string> = {
  ready: 'Ready',
  live: 'In progress',
  completed: 'Completed',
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
