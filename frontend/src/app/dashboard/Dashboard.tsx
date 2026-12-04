import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EASE } from '../../components/motion'
import { Reveal } from '../../components/Reveal'
import { primaryButton } from '../../components/styles'
import { api } from '../../lib/api'
import type { InterviewSummary } from '../../lib/types'
import { DIMENSION_LABEL, interviewDetails, interviewLink, practiceInsights, STATUS_LABEL } from '../insights'
import { firstName, useAppContext } from '../layout/appContext'
import { PageHeader } from '../layout/PageHeader'
import { ScoreTrend } from './ScoreTrend'

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const WAVE_HEIGHTS = Array.from({ length: 24 }, (_, i) => 10 + ((i * 29) % 46))
const RECENT = 4

export default function Dashboard() {
  const { profile } = useAppContext()
  const [interviews, setInterviews] = useState<InterviewSummary[] | null>(null)

  useEffect(() => {
    api<InterviewSummary[]>('/interviews').then(setInterviews).catch(() => setInterviews([]))
  }, [])

  const insights = practiceInsights(interviews ?? [])
  const scoredCount = interviews?.filter((i) => i.overall !== null).length ?? 0
  const stats = [
    { label: 'Interviews completed', value: interviews ? String(insights.completed) : '–', unit: '' },
    { label: 'Average score', value: insights.average !== null ? String(insights.average) : '–', unit: insights.average !== null ? '/ 5' : '' },
    { label: 'Focus on next', value: insights.focus ? DIMENSION_LABEL[insights.focus] : '–', unit: '' },
  ]

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title={`${greeting(new Date().getHours())}, ${firstName(profile)}.`} subtitle="Here's where your practice stands." />

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
        className="grid-paper relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[30px] border border-line p-8 sm:p-10"
      >
        <div className="max-w-md">
          <h2 className="text-[30px] leading-tight font-extrabold tracking-[-0.03em]">Practise your next interview</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-muted">Resume, job, a quick mic check, and you're in. A few minutes, start to finish.</p>
          <Link to="/app/interviews/new" className={`${primaryButton} mt-6`}>Set up an interview</Link>
        </div>
        <div aria-hidden="true" className="flex h-14 items-center gap-1.5 opacity-80">
          {WAVE_HEIGHTS.map((height, i) => (
            <motion.span
              key={i}
              className="block w-1 rounded-full bg-accent"
              style={{ height }}
              animate={{ scaleY: [0.2, 1, 0.2] }}
              transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.05, ease: 'easeInOut' }}
            />
          ))}
        </div>
      </motion.section>

      <dl className="mt-10 grid grid-cols-1 border-y border-line sm:grid-cols-3">
        {stats.map(({ label, value, unit }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 + i * 0.08, ease: EASE }}
            className={`py-7 ${i > 0 ? 'border-t border-line sm:border-t-0 sm:border-l sm:pl-8' : ''}`}
          >
            <dt className="text-[14px] text-muted">{label}</dt>
            <dd className="mt-2 font-display text-[40px] leading-none font-extrabold tracking-[-0.035em]">
              {value}
              {unit && <span className="text-[20px] text-muted"> {unit}</span>}
            </dd>
          </motion.div>
        ))}
      </dl>

      <Reveal className="mt-12">
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-[22px] font-bold tracking-[-0.02em]">Overall score over time</h2>
            {scoredCount > 0 && <p className="text-sm text-muted">{scoredCount} scored {scoredCount === 1 ? 'interview' : 'interviews'}</p>}
          </div>
          {scoredCount >= 2 ? (
            <div className="rounded-[26px] border border-line bg-raised p-5 sm:p-8">
              <ScoreTrend interviews={interviews ?? []} />
            </div>
          ) : (
            <p className="rounded-[22px] bg-panel px-6 py-8 text-[15px] text-muted">
              {scoredCount === 1 ? 'One more completed interview and your trend appears here.' : 'Complete two interviews to see how your score changes.'}
            </p>
          )}
        </section>
      </Reveal>

      {interviews && interviews.length > 0 && (
        <Reveal className="mt-12">
          <section>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-[22px] font-bold tracking-[-0.02em]">Recent interviews</h2>
              <Link to="/app/history" className="text-sm text-muted hover:text-fg">See all</Link>
            </div>
            <ul className="border-t border-line">
              {interviews.slice(0, RECENT).map((interview) => (
                <li key={interview.id}>
                  <Link to={interviewLink(interview)} className="group flex items-center justify-between gap-4 border-b border-line py-4">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{interview.role ?? 'Interview'}</span>
                      <span className="block truncate text-sm text-muted">{interviewDetails(interview)}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted transition-colors group-hover:text-fg">
                      {interview.overall !== null ? `${interview.overall} / 5` : STATUS_LABEL[interview.status]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      )}
    </div>
  )
}
