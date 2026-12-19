import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import type { DeliverySummary, QuestionReport, Scores } from '../lib/types'
import { highlightQuotes, SCORE_LABELS } from './format'

const SCORE_KEYS = Object.keys(SCORE_LABELS) as (keyof Scores)[]

/** The overall score as a ring that draws itself in. */
export function ScoreRing({ score }: { score: number | null }) {
  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="none" strokeWidth="8" className="stroke-line" />
        {score !== null && (
          <motion.circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className="stroke-accent"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: score / 5 }}
            transition={{ duration: 1.2, delay: 0.2, ease: EASE }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[44px] leading-none font-extrabold tracking-[-0.04em]">{score ?? '–'}</span>
        <span className="mt-1 text-[13px] text-muted">out of 5</span>
      </div>
    </div>
  )
}

/** A 1 to 5 score as five segments that fill in. */
export function ScoreBar({ score, label }: { score: number; label: string }) {
  return (
    <div role="img" aria-label={`${label}: ${score} out of 5`}>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="text-muted">{label}</span>
        <span className="font-semibold tabular-nums">{score}/5</span>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className="h-1.5 overflow-hidden rounded-full bg-line">
            {step <= score && (
              <motion.span
                className="block h-full rounded-full bg-accent"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                style={{ originX: 0 }}
                transition={{ duration: 0.35, delay: step * 0.08, ease: EASE }}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

export function ScoreBars({ scores }: { scores: Scores }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {SCORE_KEYS.map((key) => <ScoreBar key={key} score={scores[key]} label={SCORE_LABELS[key]} />)}
    </div>
  )
}

function Note({ tone, title, children }: { tone: 'good' | 'fix' | 'model'; title: string; children: ReactNode }) {
  const styles = {
    good: 'border-emerald-500/20 bg-emerald-500/[0.06] [&_i]:bg-emerald-500',
    fix: 'border-amber-500/25 bg-amber-500/[0.07] [&_i]:bg-amber-500',
    model: 'border-accent/20 bg-soft [&_i]:bg-accent',
  }[tone]
  return (
    <div className={`rounded-2xl border p-5 ${styles}`}>
      <p className="flex items-center gap-2 text-[13px] font-semibold">
        <i className="size-1.5 rounded-full" />
        {title}
      </p>
      <p className="mt-2 text-[15px] leading-relaxed">{children}</p>
    </div>
  )
}

const STATUS_LABEL = { skipped: 'Skipped', not_reached: 'Not reached' }
const STATUS_NOTE = { skipped: 'You skipped this question.', not_reached: 'The interview ended before this question.' }

function averageOf(scores: Scores) {
  return Math.round(((scores.relevance + scores.specificity + scores.structure) / 3) * 10) / 10
}

/** One question as a row that opens to show the answer, the scores and the feedback. */
export function QuestionSection({ number, report, startOpen }: { number: number; report: QuestionReport; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen)
  const answered = report.status === 'answered'

  return (
    <Reveal>
      <article className={`rounded-[24px] border bg-raised transition-colors ${open ? 'border-fg/15' : 'border-line hover:border-fg/15'}`}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex w-full items-start gap-4 p-5 text-left sm:p-7"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-panel font-display text-[15px] font-extrabold tabular-nums ring-1 ring-line">
            {number}
          </span>
          <h3 className={`flex-1 pt-0.5 text-[18px] leading-snug font-bold tracking-[-0.01em] ${open ? '' : 'line-clamp-2'}`}>
            {report.question}
          </h3>
          <span className="flex shrink-0 items-center gap-3 pt-1">
            {report.scores ? (
              <span className="text-[14px] font-semibold tabular-nums">{averageOf(report.scores)}<span className="text-muted">/5</span></span>
            ) : (
              !answered && <span className="rounded-full bg-panel px-2.5 py-0.5 text-[12px] text-muted ring-1 ring-line">{STATUS_LABEL[report.status as keyof typeof STATUS_LABEL]}</span>
            )}
            <ChevronDown size={18} className={`text-muted transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-6 border-t border-line p-5 sm:p-7">
                {answered ? (
                  <>
                    <div className="flex flex-col gap-3">
                      {report.exchange.map((line, i) =>
                        line.speaker === 'candidate' ? (
                          <blockquote key={i} className="rounded-2xl bg-panel p-5 text-[15px] leading-[1.75] ring-1 ring-line">
                            <p className="mb-2 text-[12px] font-semibold tracking-wide text-muted uppercase">Your answer</p>
                            {highlightQuotes(line.text || '(skipped)', report.evidence)}
                          </blockquote>
                        ) : (
                          <p key={i} className="text-[14px] leading-relaxed text-muted">
                            <span className="font-semibold text-fg">Interviewer · </span>
                            {line.text}
                          </p>
                        ),
                      )}
                    </div>
                    {report.scores && <ScoreBars scores={report.scores} />}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {report.went_well && <Note tone="good" title="What went well">{report.went_well}</Note>}
                      {report.to_improve && <Note tone="fix" title="What to improve">{report.to_improve}</Note>}
                    </div>
                  </>
                ) : (
                  <p className="text-[15px] text-muted">{STATUS_NOTE[report.status as keyof typeof STATUS_NOTE]}</p>
                )}
                <Note tone="model" title="A strong answer would cover">{report.strong_answer}</Note>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    </Reveal>
  )
}

function Measure({ label, value, guide }: { label: string; value: string; guide?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-raised p-5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-2 font-display text-[30px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{value}</dd>
      {guide && <p className="mt-2 text-[12px] text-muted">{guide}</p>}
    </div>
  )
}

export function DeliveryPanel({ delivery, typed }: { delivery: DeliverySummary | null; typed: boolean }) {
  if (!delivery) {
    return (
      <p className="rounded-2xl border border-line bg-panel p-6 text-[15px] text-muted">
        {typed ? 'This was a typed interview, so speaking pace and delivery were not measured.' : 'No delivery measurements were recorded for this interview.'}
      </p>
    )
  }
  const percent = (ratio?: number) => (ratio === undefined ? null : `${Math.round(ratio * 100)}%`)

  return (
    <div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {delivery.pace != null && <Measure label="Speaking pace" value={`${delivery.pace} wpm`} guide="A common guide is 120 to 160" />}
        {delivery.fillers !== undefined && <Measure label="Filler words" value={String(delivery.fillers)} guide={`${delivery.fillers_per_100} per 100 words`} />}
        {delivery.long_pauses !== undefined && <Measure label="Long pauses" value={String(delivery.long_pauses)} guide="Gaps over 1.5 seconds" />}
        {delivery.average_start_delay !== undefined && <Measure label="Time to start" value={`${delivery.average_start_delay}s`} guide="Average before your first word" />}
        {percent(delivery.facing_screen) && <Measure label="Facing the screen" value={percent(delivery.facing_screen)!} guide="From head direction" />}
        {percent(delivery.in_frame) && <Measure label="In frame" value={percent(delivery.in_frame)!} guide="Face visible to the camera" />}
      </dl>
      <div className="mt-3 rounded-2xl bg-panel p-6 ring-1 ring-line">
        {delivery.tips.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {delivery.tips.map((tip) => (
              <li key={tip} className="flex gap-3 text-[15px] leading-relaxed"><span className="mt-2.5 h-px w-4 shrink-0 bg-accent" />{tip}</li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-muted">No delivery issues stood out.</p>
        )}
      </div>
      <p className="mt-4 text-[12px] leading-relaxed text-muted">
        Filler sounds like "um" and "uh" aren't picked up by the transcription, so only filler words such as "basically"
        and "you know" are counted. Camera measures are approximate and never use or store your video.
      </p>
    </div>
  )
}
