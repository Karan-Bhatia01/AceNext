import { AnimatePresence, motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DeleteButton } from '../../components/DeleteButton'
import { FormMessage } from '../../components/FormMessage'
import { Segmented } from '../../components/Segmented'
import { input, primaryButton } from '../../components/styles'
import { api, errorMessage } from '../../lib/api'
import type { InterviewSummary } from '../../lib/types'
import { filterInterviews, interviewDetails, interviewLink, STATUS_LABEL, type KindFilter, type StatusFilter } from '../insights'
import { PageHeader } from '../layout/PageHeader'

export default function History() {
  const [interviews, setInterviews] = useState<InterviewSummary[] | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [kind, setKind] = useState<KindFilter>('all')
  const [error, setError] = useState('')

  useEffect(() => {
    api<InterviewSummary[]>('/interviews').then(setInterviews).catch(() => setInterviews([]))
  }, [])

  async function remove(id: string) {
    setError('')
    try {
      await api(`/interviews/${id}`, { method: 'DELETE' })
      setInterviews((list) => list?.filter((i) => i.id !== id) ?? null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (!interviews) return null
  const shown = filterInterviews(interviews, search, status, kind)

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="History" subtitle="Every interview you've set up, with its report." />

      {interviews.length === 0 ? (
        <div className="grid-paper rounded-[26px] border border-line px-8 py-14 text-center">
          <p className="text-[17px]">No interviews yet.</p>
          <Link to="/app/interviews/new" className={`${primaryButton} mt-6`}>Set up your first interview</Link>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            <label className="relative block">
              <span className="sr-only">Search by role or company</span>
              <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by role or company" className={`${input} pl-11`} />
            </label>
            <div className="flex flex-wrap gap-3">
              <Segmented
                label="Status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'live', label: 'In progress' },
                  { value: 'ready', label: 'Ready' },
                ]}
              />
              <Segmented
                label="Type"
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'all', label: 'Any type' },
                  { value: 'technical', label: 'Technical' },
                  { value: 'behavioural', label: 'Behavioural' },
                  { value: 'mixed', label: 'Mixed' },
                ]}
              />
            </div>
          </div>

          <p className="mt-8 text-sm text-muted" aria-live="polite">
            {shown.length} of {interviews.length} {interviews.length === 1 ? 'interview' : 'interviews'}
          </p>
          <div className="mt-3"><FormMessage error={error} /></div>
          <ul className="mt-2 border-t border-line">
            <AnimatePresence initial={false}>
              {shown.map((interview) => (
                <motion.li
                  key={interview.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center gap-4 overflow-hidden border-b border-line py-4"
                >
                  <Link to={interviewLink(interview)} className="group flex min-w-0 flex-1 items-center justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block truncate font-medium group-hover:underline">
                        {interview.role ?? 'Interview'}{interview.company ? ` at ${interview.company}` : ''}
                      </span>
                      <span className="block truncate text-sm text-muted">{interviewDetails(interview)}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      {interview.overall !== null ? (
                        <span className="font-display text-[24px] font-extrabold tracking-[-0.02em]">{interview.overall}<span className="text-sm text-muted"> / 5</span></span>
                      ) : (
                        <span className="text-sm text-muted">{STATUS_LABEL[interview.status]}</span>
                      )}
                    </span>
                  </Link>
                  <DeleteButton label={`Delete the ${interview.role ?? ''} interview`} onDelete={() => remove(interview.id)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {shown.length === 0 && <p className="py-10 text-center text-muted">No interviews match those filters.</p>}
        </>
      )}
    </div>
  )
}
