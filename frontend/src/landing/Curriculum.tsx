import { AnimatePresence, motion } from 'framer-motion'
import { Check, MessageSquareQuote } from 'lucide-react'
import { useState } from 'react'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import { Segmented } from '../components/Segmented'
import { SectionIntro } from './SectionIntro'
import { card } from './styles'

type TrackName = 'Technical' | 'Behavioural' | 'Mixed'

const TRACKS: Record<TrackName, { summary: string; practise: string[]; question: string; strongAnswer: string[] }> = {
  Technical: {
    summary: 'Your own projects, explored in depth.',
    practise: ['The projects on your resume, explained properly', 'Fundamentals the job description asks for', 'Debugging and design trade-offs'],
    question: 'How would you make that payment API safe to retry?',
    strongAnswer: ['Idempotency keys', 'Where they are stored', 'What the client sees on a retry'],
  },
  Behavioural: {
    summary: 'Stories that land with a clear outcome.',
    practise: ['Conflict, ownership and failure', 'Structuring an answer from start to result', 'Talking about impact with numbers'],
    question: 'Tell me about a time you disagreed with a teammate.',
    strongAnswer: ['The disagreement in one line', 'How you compared options', 'What was decided and the result'],
  },
  Mixed: {
    summary: 'The full interview, end to end.',
    practise: ['Switching between technical and personal questions', 'Follow-ups that test how deep you go', 'Pacing yourself across a whole session'],
    question: "Walk me through a decision you'd make differently today.",
    strongAnswer: ['The context', 'What you chose and why', 'What you would do now'],
  },
}

const NAMES = Object.keys(TRACKS) as TrackName[]

function TrackDetails({ name }: { name: TrackName }) {
  const track = TRACKS[name]

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="grid gap-6 md:grid-cols-2"
    >
      <div className="p-2 sm:p-4">
        <p className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">{name}</p>
        <p className="mt-2 text-[16px] text-muted">{track.summary}</p>
        <p className="mt-8 text-[13px] font-medium text-muted">You'll practise</p>
        <ul className="mt-4 flex flex-col gap-4">
          {track.practise.map((item, i) => (
            <motion.li
              key={item}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: 0.08 + i * 0.06, ease: EASE }}
              className="flex items-start gap-3 text-[16px] leading-snug"
            >
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-soft text-accent">
                <Check size={12} strokeWidth={3} />
              </span>
              {item}
            </motion.li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col rounded-[22px] bg-panel p-6 sm:p-8">
        <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
          <MessageSquareQuote size={15} />
          A question you might get
        </p>
        <p className="mt-4 font-display text-[24px] leading-snug font-bold tracking-[-0.02em]">"{track.question}"</p>
        <p className="mt-auto pt-8 text-[13px] font-medium text-muted">A strong answer covers</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {track.strongAnswer.map((point) => (
            <span key={point} className="rounded-full border border-line bg-raised px-3.5 py-1.5 text-[14px]">
              {point}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

export function Curriculum() {
  const [active, setActive] = useState<TrackName>('Technical')

  return (
    <section id="curriculum" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-6xl px-6 py-32">
        <SectionIntro
          centered
          label="Curriculum"
          title="A curriculum built around you."
          text="Every session is planned from your resume and the role you want. Pick a track and practise it out loud."
        />

        <Reveal delay={0.2} className="mt-14 flex justify-center">
          <Segmented label="Interview track" options={NAMES.map((name) => ({ value: name, label: name }))} value={active} onChange={setActive} />
        </Reveal>

        <Reveal delay={0.3} className={`${card} mt-8 p-4 sm:p-6`}>
          <AnimatePresence mode="wait">
            <TrackDetails key={active} name={active} />
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
  )
}
