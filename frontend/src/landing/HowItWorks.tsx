import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { EASE } from '../components/motion'
import { sectionTitle } from './styles'

const STEPS = [
  { title: 'Add your resume and the job', text: "We pull out your skills, projects and the job's requirements. You check them before a single question is asked." },
  { title: 'Have the conversation', text: 'Answer out loud in a short, focused session. The interviewer speaks, listens, and follows up on what you say.' },
  { title: 'Read your report card', text: 'Feedback on every answer, quoting your own words, with the three things to work on first.' },
]

const SKILLS = ['Python', 'FastAPI', 'PostgreSQL', 'Redis', 'System design']
const FIXES = ['Finish with the outcome', 'Fewer fillers in openings', 'Put numbers on your impact']

function ResumeVisual() {
  return (
    <div className="flex h-full items-center gap-6 p-8">
      <div className="flex h-full max-h-64 w-2/5 flex-col gap-2.5 rounded-xl border border-line bg-bg p-5">
        {[90, 60, 75, 45, 80, 55, 70].map((width, i) => (
          <span key={i} className="h-2 rounded-full bg-line" style={{ width: `${width}%` }} />
        ))}
      </div>
      <ul className="flex flex-1 flex-col gap-2.5">
        {SKILLS.map((skill, i) => (
          <motion.li
            key={skill}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.15 + i * 0.12, ease: EASE }}
            className="flex items-center gap-2.5 text-[15px]"
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-accent text-on-accent">
              <Check size={12} strokeWidth={3} />
            </span>
            {skill}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function TalkVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-6 p-8">
      <p className="font-display text-[22px] leading-snug font-bold">"What would you change if traffic grew ten times?"</p>
      <div aria-hidden="true" className="flex h-14 items-center gap-1.5">
        {Array.from({ length: 28 }, (_, i) => (
          <motion.span
            key={i}
            className="block w-1 rounded-full bg-accent"
            style={{ height: 12 + ((i * 37) % 44) }}
            animate={{ scaleY: [0.25, 1, 0.25] }}
            transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.05, ease: 'easeInOut' }}
          />
        ))}
      </div>
      <p className="text-[15px] text-muted">Listening…</p>
    </div>
  )
}

function ReportVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-5 p-8">
      <p className="text-sm text-muted">Work on these first</p>
      {FIXES.map((fix, i) => (
        <motion.div
          key={fix}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 + i * 0.15, ease: EASE }}
          className="flex items-baseline gap-4 border-b border-line pb-4"
        >
          <span className="font-display text-[28px] leading-none font-extrabold text-accent">{i + 1}</span>
          <span className="text-[17px]">{fix}</span>
        </motion.div>
      ))}
    </div>
  )
}

const VISUALS = [ResumeVisual, TalkVisual, ReportVisual]

/** On wide screens the section pins while you scroll through it, one step at a time. */
export function HowItWorks() {
  const section = useRef<HTMLElement>(null)
  const [step, setStep] = useState(0)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    setStep(Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length)))
  })

  const Visual = VISUALS[step]

  return (
    <section id="how" ref={section} className="scroll-mt-16 border-t border-line md:h-[260vh]">
      <div className="md:sticky md:top-0 md:flex md:h-screen md:items-center">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 py-24 md:grid-cols-2">
          <div>
            <h2 className={`${sectionTitle} max-w-[12ch]`}>How a session works.</h2>
            <ol className="relative mt-12 flex flex-col gap-8 pl-8">
              <span aria-hidden="true" className="absolute top-1 bottom-1 left-0 w-px bg-line" />
              <motion.span aria-hidden="true" style={{ scaleY: scrollYProgress }} className="absolute top-1 bottom-1 left-0 hidden w-px origin-top bg-fg md:block" />
              {STEPS.map((s, i) => (
                <li key={s.title} className={`transition-opacity duration-500 ${i === step ? 'opacity-100' : 'md:opacity-35'}`}>
                  <p className="text-sm text-muted">Step {i + 1}</p>
                  <h3 className="mt-1 text-[24px] font-bold tracking-[-0.02em]">{s.title}</h3>
                  <p className="mt-2 max-w-[30em] text-[16px] leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="aspect-[5/4] overflow-hidden rounded-[30px] border border-line bg-panel">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                className="h-full"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <Visual />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
