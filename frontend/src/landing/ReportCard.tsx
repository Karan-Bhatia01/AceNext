import { motion } from 'framer-motion'
import { BarChart3, Mic, Quote } from 'lucide-react'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import { SectionIntro } from './SectionIntro'
import { card } from './styles'

const SCORES = [
  { label: 'Relevance', score: 4 },
  { label: 'Specific detail', score: 3 },
  { label: 'Structure', score: 4 },
]
const OVERALL = (SCORES.reduce((sum, s) => sum + s.score, 0) / SCORES.length).toFixed(1)

const DELIVERY = [
  { label: 'Pace', value: '142', unit: 'wpm' },
  { label: 'Long pauses', value: '2', unit: '' },
  { label: 'Facing screen', value: '86', unit: '%' },
]

const POINTS = [
  { icon: Quote, title: 'Quotes your exact words', text: 'Every point links back to something you actually said.' },
  { icon: BarChart3, title: 'Scores each answer', text: 'Relevance, specific detail and structure, each out of 5.' },
  { icon: Mic, title: 'Shows how you spoke', text: 'Pace, long pauses and how often you faced the screen.' },
]

const inView = { once: true, margin: '-100px' } as const

function ScoreBar({ label, score, index }: { label: string; score: number; index: number }) {
  return (
    <div className="grid grid-cols-[110px_1fr_32px] items-center gap-3 text-[14px]">
      <span className="text-muted">{label}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-line">
        <motion.span
          className="block h-full origin-left rounded-full bg-fg"
          style={{ width: `${(score / 5) * 100}%` }}
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={inView}
          transition={{ duration: 0.9, delay: 0.4 + index * 0.12, ease: EASE }}
        />
      </span>
      <span className="text-right font-medium tabular-nums">{score}/5</span>
    </div>
  )
}

function Evidence() {
  return (
    <blockquote className="rounded-2xl bg-panel p-5 text-[15px] leading-relaxed">
      <p className="mb-2 text-[12px] font-medium text-muted">From your answer</p>
      "Our data was relational, so I suggested{' '}
      <span className="relative inline">
        <motion.span
          aria-hidden="true"
          className="absolute -inset-x-0.5 inset-y-0 origin-left rounded bg-soft"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={inView}
          transition={{ duration: 0.7, delay: 0.9, ease: EASE }}
        />
        <span className="relative text-accent">we test both with a small prototype</span>
      </span>{' '}
      and compare query times."
    </blockquote>
  )
}

function SampleReport() {
  return (
    <article className={`${card} p-6 sm:p-8`}>
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted">Report card · Question 2 of 3</p>
          <h3 className="mt-1 text-[20px] leading-snug font-bold tracking-[-0.02em]">
            Tell me about a time you disagreed with a teammate.
          </h3>
        </div>
        <div className="flex shrink-0 flex-col items-center rounded-2xl border border-line px-4 py-2.5">
          <span className="font-display text-[26px] leading-none font-extrabold">{OVERALL}</span>
          <span className="mt-1 text-[11px] text-muted">out of 5</span>
        </div>
      </header>

      <div className="mt-7 flex flex-col gap-3.5">
        {SCORES.map((s, i) => (
          <ScoreBar key={s.label} label={s.label} score={s.score} index={i} />
        ))}
      </div>

      <div className="mt-7">
        <Evidence />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line p-4">
          <p className="text-[12px] font-medium text-accent">Went well</p>
          <p className="mt-1.5 text-[14px] leading-relaxed">You compared both options with a clear reason.</p>
        </div>
        <div className="rounded-2xl border border-line p-4">
          <p className="text-[12px] font-medium text-warn">To improve</p>
          <p className="mt-1.5 text-[14px] leading-relaxed">Finish with what was decided and how it turned out.</p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5">
        {DELIVERY.map(({ label, value, unit }) => (
          <div key={label}>
            <dt className="text-[12px] text-muted">{label}</dt>
            <dd className="mt-1 font-display text-[22px] leading-none font-bold">
              {value}
              <span className="ml-0.5 text-[13px] font-medium text-muted">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

export function ReportCard() {
  return (
    <section id="report" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto grid max-w-6xl items-center gap-16 px-6 py-32 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <SectionIntro
            label="Report card"
            title="A report card that quotes you."
            text="No vague grades. Every mark is tied to what you said, so you know exactly what to change next time."
          />
          <ul className="mt-10 flex flex-col gap-6">
            {POINTS.map(({ icon: Icon, title, text }, i) => (
              <motion.li
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={inView}
                transition={{ duration: 0.7, delay: 0.35 + i * 0.08, ease: EASE }}
                className="flex gap-4"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-accent">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-muted">{text}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>

        <Reveal delay={0.15}>
          <SampleReport />
        </Reveal>
      </div>
    </section>
  )
}
