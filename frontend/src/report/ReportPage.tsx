import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../app/layout/PageHeader'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import { primaryButton, secondaryButton } from '../components/styles'
import { api, ApiError, errorMessage } from '../lib/api'
import type { Report } from '../lib/types'
import { Reading } from '../setup/parts'
import { averageScores } from './format'
import { DeliveryPanel, QuestionSection, ScoreBars, ScoreRing } from './parts'

/** The saved report, or write it now if this is the first visit (takes a few seconds). */
async function fetchOrWriteReport(interviewId: string, onWriting: () => void): Promise<Report> {
  try {
    return await api<Report>(`/interviews/${interviewId}/report`)
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 404)) throw err
    onWriting()
    return api<Report>(`/interviews/${interviewId}/report`, { method: 'POST' })
  }
}

function SectionTitle({ children }: { children: string }) {
  return <h2 className="mb-6 text-[28px] leading-tight font-extrabold tracking-[-0.03em]">{children}</h2>
}

export default function ReportPage() {
  const { interviewId } = useParams()
  const [report, setReport] = useState<Report | null>(null)
  const [writing, setWriting] = useState(false)
  const [error, setError] = useState('')

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    fetchOrWriteReport(interviewId ?? '', () => active && setWriting(true))
      .then((loaded) => active && setReport(loaded))
      .catch((err) => active && setError(errorMessage(err)))
      .finally(() => active && setWriting(false))
    return () => {
      active = false
    }
  }, [interviewId, attempt])

  function retry() {
    setError('')
    setAttempt((n) => n + 1)
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14 sm:px-10">
        <p className="text-muted">{error}</p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={retry} className={primaryButton}>Try again</button>
          <Link to="/app" className={secondaryButton}>Back to dashboard</Link>
        </div>
      </div>
    )
  }
  if (writing || !report) {
    return <div className="mx-auto max-w-3xl px-6 py-14 sm:px-10">{writing && <Reading label="Writing your report card. This takes a few seconds." />}</div>
  }

  const averages = averageScores(report)
  const answered = report.questions.filter((q) => q.status === 'answered').length

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Report card" subtitle={report.role} />

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="overflow-hidden rounded-[30px] border border-line bg-raised"
      >
        <div className="grid-paper flex flex-col gap-8 p-8 sm:flex-row sm:items-center sm:p-10">
          <ScoreRing score={report.overall} />
          <div className="flex-1">
            <p className="text-[13px] font-medium text-muted">
              Average across {answered} of {report.questions.length} questions answered
            </p>
            {averages ? <div className="mt-5"><ScoreBars scores={averages} /></div> : <p className="mt-3 text-[15px] text-muted">No answers were scored.</p>}
          </div>
        </div>
        <p className="border-t border-line p-8 text-[17px] leading-relaxed sm:px-10">{report.summary}</p>
      </motion.section>

      {report.top_fixes.length > 0 && (
        <section className="mt-16">
          <SectionTitle>Work on these first</SectionTitle>
          <ol className="grid gap-3">
            {report.top_fixes.map((fix, i) => (
              <Reveal key={fix} delay={i * 0.08}>
                <li className="flex gap-5 rounded-[22px] border border-line bg-raised p-5 sm:p-6">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-soft font-display text-[17px] font-extrabold text-accent">{i + 1}</span>
                  <span className="pt-1 text-[16px] leading-relaxed">{fix}</span>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-16">
        <SectionTitle>Answer by answer</SectionTitle>
        <div className="flex flex-col gap-3">
          {report.questions.map((question, i) => (
            <QuestionSection key={question.question} number={i + 1} report={question} startOpen={i === 0} />
          ))}
        </div>
      </section>

      <section className="mt-16">
        <SectionTitle>How you came across</SectionTitle>
        <Reveal><DeliveryPanel delivery={report.delivery} typed={report.typed} /></Reveal>
      </section>

      <section className="mt-16 rounded-[30px] bg-panel p-8 ring-1 ring-line sm:p-10">
        <SectionTitle>Before your next interview</SectionTitle>
        {report.practice_plan.length > 0 && (
          <ol className="mb-8 flex flex-col gap-4">
            {report.practice_plan.map((item, i) => (
              <li key={item} className="flex gap-4 text-[16px] leading-relaxed">
                <span className="w-5 shrink-0 font-display font-extrabold text-muted tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                {item}
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-wrap gap-3">
          <Link to="/app/interviews/new" className={primaryButton}>Practise again</Link>
          <Link to="/app" className={secondaryButton}>Back to dashboard</Link>
        </div>
      </section>
    </div>
  )
}
