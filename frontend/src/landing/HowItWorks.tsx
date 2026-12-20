import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import type { ComponentType } from 'react'
import { EASE } from '../components/motion'
import { SectionIntro } from './SectionIntro'
import { card } from './styles'

const SKILLS = ['Python', 'FastAPI', 'PostgreSQL', 'System design']
const FIXES = ['Finish with the outcome', 'Put numbers on your impact', 'Lead with your point']
const inView = { once: true, margin: '-80px' } as const

function ResumeVisual() {
  return (
    <div className="flex flex-wrap gap-2">
      {SKILLS.map((skill, i) => (
        <motion.span
          key={skill}
          initial={{ opacity: 0, scale: 0.85 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={inView}
          transition={{ duration: 0.4, delay: 0.3 + i * 0.1, ease: EASE }}
          className="flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-[13px]"
        >
          <Check size={12} strokeWidth={3} className="text-accent" />
          {skill}
        </motion.span>
      ))}
    </div>
  )
}

function TalkVisual() {
  return (
    <div aria-hidden="true" className="flex h-[58px] items-center gap-1">
      {Array.from({ length: 26 }, (_, i) => (
        <motion.span
          key={i}
          className="block w-1 rounded-full bg-accent"
          style={{ height: 10 + ((i * 37) % 40) }}
          animate={{ scaleY: [0.3, 1, 0.3] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.05, ease: 'easeInOut' }}
        />
      ))}
    </div>
  )
}

function ReportVisual() {
  return (
    <ol className="flex flex-col gap-2">
      {FIXES.map((fix, i) => (
        <motion.li
          key={fix}
          initial={{ opacity: 0, x: -10 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={inView}
          transition={{ duration: 0.4, delay: 0.3 + i * 0.1, ease: EASE }}
          className="flex items-center gap-3 text-[14px]"
        >
          <span className="font-display text-[18px] font-extrabold text-accent">{i + 1}</span>
          {fix}
        </motion.li>
      ))}
    </ol>
  )
}

const STEPS: { title: string; text: string; Visual: ComponentType }[] = [
  {
    title: 'Add your resume and the job',
    text: "We pull out your skills, projects and the job's requirements. You check them before any question is asked.",
    Visual: ResumeVisual,
  },
  {
    title: 'Have the conversation',
    text: 'Answer out loud in a short, focused session. The interviewer speaks, listens and follows up on what you say.',
    Visual: TalkVisual,
  },
  {
    title: 'Read your report card',
    text: 'Feedback on every answer, quoting your own words, with the three things to work on first.',
    Visual: ReportVisual,
  },
]

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 border-t border-line bg-panel">
      <div className="mx-auto max-w-6xl px-6 py-32">
        <SectionIntro
          label="How it works"
          title="How a session works."
          text="Three steps from your resume to a report card you can act on."
        />

        <ol className="mt-16 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ title, text, Visual }, i) => (
            <motion.li
              key={title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={inView}
              transition={{ duration: 0.7, delay: i * 0.12, ease: EASE }}
              className={`${card} flex flex-col p-7`}
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-fg font-display text-[15px] font-bold text-bg">
                {i + 1}
              </span>
              <h3 className="mt-6 text-[22px] leading-tight font-bold tracking-[-0.02em]">{title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{text}</p>
              <div className="mt-auto flex min-h-[120px] items-end border-t border-line pt-6">
                <Visual />
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}
