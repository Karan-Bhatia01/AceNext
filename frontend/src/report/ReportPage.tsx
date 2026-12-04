import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../app/layout/PageHeader'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import { primaryButton, secondaryButton } from '../components/styles'
import { api, ApiError, errorMessage } from '../lib/api'
import type { Report, Scores } from '../lib/types'
import { Reading } from '../setup/parts'
import { averageScores, SCORE_LABELS } from './format'
import { DeliveryPanel, QuestionSection, ScoreDots } from './parts'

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

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Report card" subtitle={report.role} />

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="grid-paper rounded-[30px] border border-line p-8 sm:p-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-muted">Average across your answers</p>
            <p className="mt-1 font-display text-[72px] leading-none font-extrabold tracking-[-0.05em]">
              {report.overall ?? '–'}<span className="text-[28px] text-muted"> / 5</span>
            </p>
          </div>
          {averages && (
            <div className="flex gap-8">
              {(Object.keys(SCORE_LABELS) as (keyof Scores)[]).map((key) => <ScoreDots key={key} score={averages[key]} label={SCORE_LABELS[key]} />)}
            </div>
          )}
        </div>
        <p className="mt-8 text-[17px] leading-relaxed">{report.summary}</p>
      </motion.section>

      {report.top_fixes.length > 0 && (
        <section className="mt-14">
          <SectionTitle>Work on these first</SectionTitle>
          <ol className="flex flex-col">
            {report.top_fixes.map((fix, i) => (
              <Reveal key={fix} delay={i * 0.08}>
                <li className="flex items-baseline gap-5 border-t border-line py-5">
                  <span className="font-display text-[32px] leading-none font-extrabold text-accent">{i + 1}</span>
                  <span className="text-[17px] leading-relaxed">{fix}</span>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-14">
        <SectionTitle>Answer by answer</SectionTitle>
        <div className="flex flex-col gap-5">
          {report.questions.map((question, i) => <QuestionSection key={question.question} number={i + 1} report={question} />)}
        </div>
      </section>

      <section className="mt-14">
        <SectionTitle>How you came across</SectionTitle>
        <Reveal><DeliveryPanel delivery={report.delivery} typed={report.typed} /></Reveal>
      </section>

      {report.practice_plan.length > 0 && (
        <section className="mt-14 rounded-[26px] bg-panel p-8 sm:p-10">
          <SectionTitle>Before your next interview</SectionTitle>
          <ul className="flex flex-col gap-3">
            {report.practice_plan.map((item) => (
              <li key={item} className="flex gap-3 text-[16px] leading-relaxed"><span className="mt-3 h-px w-4 shrink-0 bg-accent" />{item}</li>
            ))}
          </ul>
          <Link to="/app/interviews/new" className={`${primaryButton} mt-8`}>Practise again</Link>
        </section>
      )}
    </div>
  )
}
