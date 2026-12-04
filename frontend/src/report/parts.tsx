import { motion } from 'framer-motion'
import { Reveal } from '../components/Reveal'
import type { DeliverySummary, QuestionReport, Scores } from '../lib/types'
import { highlightQuotes, SCORE_LABELS } from './format'

/** A 1 to 5 score as five dots that pop in. */
export function ScoreDots({ score, label }: { score: number; label: string }) {
  return (
    <div>
      <p className="text-[13px] text-muted">{label}</p>
      <div className="mt-2 flex gap-1" role="img" aria-label={`${label}: ${score} out of 5`}>
        {[1, 2, 3, 4, 5].map((dot) => (
          <motion.span
            key={dot}
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 400, damping: 18, delay: dot * 0.05 }}
            className={`size-2.5 rounded-full ${dot <= score ? 'bg-fg' : 'bg-line'}`}
          />
        ))}
      </div>
    </div>
  )
}

const STATUS_NOTE = { skipped: 'You skipped this question.', not_reached: 'The interview ended before this question.' }

export function QuestionSection({ number, report }: { number: number; report: QuestionReport }) {
  return (
    <Reveal>
      <article className="relative overflow-hidden rounded-[24px] border border-line bg-raised py-8 pr-6 pl-14 sm:py-10 sm:pr-10 sm:pl-20">
        <span aria-hidden="true" className="absolute inset-y-0 left-9 w-px bg-accent/40 sm:left-14" />
        <span className="absolute top-8 left-3 w-6 text-center font-display text-[22px] font-extrabold text-accent sm:top-10 sm:left-6">{number}</span>

        <h3 className="text-[22px] leading-snug font-bold tracking-[-0.015em]">{report.question}</h3>

        {report.status !== 'answered' ? (
          <p className="mt-4 text-[15px] text-muted">{STATUS_NOTE[report.status]}</p>
        ) : (
          <>
            <div className="mt-6 flex flex-col gap-3">
              {report.exchange.map((line, i) =>
                line.speaker === 'candidate' ? (
                  <p key={i} className="text-[16px] leading-[1.75]">"{highlightQuotes(line.text || '(skipped)', report.evidence)}"</p>
                ) : (
                  <p key={i} className="text-[15px] text-muted">Interviewer: {line.text}</p>
                ),
              )}
            </div>

            {report.scores && (
              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-6">
                {(Object.keys(SCORE_LABELS) as (keyof Scores)[]).map((key) => (
                  <ScoreDots key={key} score={report.scores![key]} label={SCORE_LABELS[key]} />
                ))}
              </div>
            )}

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-sm font-semibold">What went well</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{report.went_well}</p>
              </div>
              <div>
                <p className="text-sm font-semibold">What to improve</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{report.to_improve}</p>
              </div>
            </div>
          </>
        )}

        <div className="mt-6 border-t border-line pt-5">
          <p className="text-sm font-semibold">A strong answer would cover</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{report.strong_answer}</p>
        </div>
      </article>
    </Reveal>
  )
}

function Measure({ label, value, guide }: { label: string; value: string; guide?: string }) {
  return (
    <div className="border-t border-line pt-4">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-1 font-display text-[30px] leading-none font-extrabold tracking-[-0.03em]">{value}</dd>
      {guide && <p className="mt-1.5 text-[13px] text-muted">{guide}</p>}
    </div>
  )
}

export function DeliveryPanel({ delivery, typed }: { delivery: DeliverySummary | null; typed: boolean }) {
  if (!delivery) {
    return (
      <p className="text-[15px] text-muted">
        {typed ? 'This was a typed interview, so speaking pace and delivery were not measured.' : 'No delivery measurements were recorded for this interview.'}
      </p>
    )
  }
  const percent = (ratio?: number) => (ratio === undefined ? null : `${Math.round(ratio * 100)}%`)

  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
        {delivery.pace != null && <Measure label="Speaking pace" value={`${delivery.pace} wpm`} guide="A common guide is 120 to 160" />}
        {delivery.fillers !== undefined && <Measure label="Filler words" value={String(delivery.fillers)} guide={`${delivery.fillers_per_100} per 100 words`} />}
        {delivery.long_pauses !== undefined && <Measure label="Long pauses" value={String(delivery.long_pauses)} guide="Gaps over 1.5 seconds" />}
        {delivery.average_start_delay !== undefined && <Measure label="Time to start" value={`${delivery.average_start_delay}s`} guide="Average before your first word" />}
        {percent(delivery.facing_screen) && <Measure label="Facing the screen" value={percent(delivery.facing_screen)!} guide="From head direction" />}
        {percent(delivery.in_frame) && <Measure label="In frame" value={percent(delivery.in_frame)!} />}
      </dl>
      {delivery.tips.length > 0 ? (
        <ul className="mt-8 flex flex-col gap-3">
          {delivery.tips.map((tip) => (
            <li key={tip} className="flex gap-3 text-[15px] leading-relaxed"><span className="mt-2.5 h-px w-4 shrink-0 bg-accent" />{tip}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-[15px] text-muted">No delivery issues stood out.</p>
      )}
      <p className="mt-6 text-[13px] text-muted">
        Filler sounds like "um" and "uh" aren't picked up by the transcription, so only filler words such as "basically"
        and "you know" are counted. Camera measures are approximate and never use or store your video.
      </p>
    </div>
  )
}
