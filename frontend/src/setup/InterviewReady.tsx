import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../app/layout/PageHeader'
import { EASE } from '../components/motion'
import { primaryButton, secondaryButton } from '../components/styles'
import { api, errorMessage } from '../lib/api'
import type { Interview, Job } from '../lib/types'

const KIND = { technical: 'Technical', behavioural: 'Behavioural', mixed: 'Mixed' }
const DIFFICULTY = { 'warm-up': 'Warm-up', standard: 'Standard', tough: 'Tough' }

/** Where a finished setup lands: a summary of the interview that's ready to take. */
export default function InterviewReady() {
  const { interviewId } = useParams()
  const [interview, setInterview] = useState<Interview | null>(null)
  const [job, setJob] = useState<Job | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Interview>(`/interviews/${interviewId}`)
      .then(async (loaded) => {
        setInterview(loaded)
        if (loaded.job_id) setJob(await api<Job>(`/jobs/${loaded.job_id}`))
      })
      .catch((err) => setError(errorMessage(err)))
  }, [interviewId])

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14 sm:px-10">
        <p className="text-muted">{error}</p>
        <Link to="/app" className={`${secondaryButton} mt-6`}>Back to dashboard</Link>
      </div>
    )
  }
  if (!interview) return null

  const { settings } = interview
  const details = [
    { label: 'Type', value: KIND[settings.kind] },
    { label: 'Length', value: `${settings.duration_minutes} minutes` },
    { label: 'Difficulty', value: DIFFICULTY[settings.difficulty] },
    { label: 'Answers', value: settings.mode === 'voice' ? 'Spoken' : 'Typed' },
  ]

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Your interview is ready" subtitle="Your setup is saved. Start whenever you like." />

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="grid-paper rounded-[30px] border border-line p-8 sm:p-10"
      >
        <p className="text-sm text-muted">
          {job?.requirements.company ?? (settings.preset_company ? settings.preset_company.toUpperCase() : 'Interview for')}
        </p>
        <h2 className="mt-1 text-[36px] leading-tight font-extrabold tracking-[-0.03em]">
          {job?.requirements.title ?? settings.preset_role ?? 'Your target role'}
        </h2>
        <dl className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-[13px] text-muted">{label}</dt>
              <dd className="mt-1 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </motion.section>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {interview.status === 'completed' ? (
          <Link to={`/app/interviews/${interview.id}/report`} className={primaryButton}>See your report card</Link>
        ) : (
          <Link to={`/interview/${interview.id}`} className={primaryButton}>
            {interview.status === 'live' ? 'Resume interview' : 'Start interview'}
          </Link>
        )}
        <Link to="/app" className={secondaryButton}>Back to dashboard</Link>
      </div>
    </div>
  )
}
