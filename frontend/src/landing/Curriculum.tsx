import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import { sectionText, sectionTitle } from './styles'

const TRACKS = [
  {
    name: 'Technical',
    summary: 'Your projects, in depth.',
    practise: ['The projects on your resume, explained properly', 'Fundamentals the job description lists', 'Debugging and design trade-offs'],
    question: 'How would you make that payment API safe to retry?',
    strongAnswer: 'idempotency keys, where they are stored, and what the client sees on a retry.',
  },
  {
    name: 'Behavioural',
    summary: 'Stories that land.',
    practise: ['Conflict, ownership and failure', 'Structuring an answer so it lands', 'Talking about results with numbers'],
    question: 'Tell me about a time you disagreed with a teammate.',
    strongAnswer: 'the disagreement in one line, how you compared options, what was decided, and the outcome.',
  },
  {
    name: 'Mixed',
    summary: 'The full interview.',
    practise: ['Switching between technical and personal questions', 'Follow-ups that test how deep you go', 'Pacing yourself across a whole interview'],
    question: "Walk me through a decision you'd make differently today.",
    strongAnswer: 'the context, what you chose and why, what you learned, and what you would do now.',
  },
]

export function Curriculum() {
  const [active, setActive] = useState(0)
  const track = TRACKS[active]

  return (
    <section id="curriculum" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-6xl px-6 py-32">
        <Reveal>
          <h2 className={`${sectionTitle} max-w-[13ch]`}>A curriculum built around you.</h2>
          <p className={`${sectionText} max-w-[32em]`}>
            Every session is planned from your resume and the role you want. Pick what to practise.
          </p>
        </Reveal>

        <Reveal delay={0.1} className="mt-16 grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
          <div role="tablist" aria-label="Interview tracks" className="flex flex-col border-t border-line">
            {TRACKS.map((t, i) => (
              <button
                key={t.name}
                type="button"
                role="tab"
                id={`track-${i}`}
                aria-selected={i === active}
                aria-controls="track-panel"
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                className="group relative flex items-baseline justify-between gap-4 border-b border-line py-6 text-left"
              >
                {i === active && (
                  <motion.span layoutId="track-marker" className="absolute top-0 left-0 h-px w-full bg-fg" transition={{ type: 'spring', stiffness: 400, damping: 36 }} />
                )}
                <span className={`font-display text-[clamp(32px,3.6vw,48px)] leading-none font-bold tracking-[-0.03em] transition-colors duration-300 ${i === active ? 'text-fg' : 'text-muted group-hover:text-fg'}`}>
                  {t.name}
                </span>
                <span className={`text-sm transition-opacity duration-300 ${i === active ? 'opacity-100' : 'opacity-0'}`}>{t.summary}</span>
              </button>
            ))}
          </div>

          <div id="track-panel" role="tabpanel" aria-labelledby={`track-${active}`} className="relative min-h-[380px] rounded-[30px] bg-panel p-8 sm:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={track.name}
                initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                <p className="text-sm text-muted">You'll practise</p>
                <ul className="mt-4 flex flex-col gap-3">
                  {track.practise.map((item, i) => (
                    <motion.li
                      key={item}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.1 + i * 0.07, ease: EASE }}
                      className="flex items-start gap-3 text-[17px] leading-snug"
                    >
                      <span className="mt-2.5 h-px w-4 shrink-0 bg-accent" />
                      {item}
                    </motion.li>
                  ))}
                </ul>

                <div className="mt-10 border-t border-line pt-8">
                  <p className="text-sm text-muted">A question you might get</p>
                  <p className="mt-3 font-display text-[26px] leading-tight font-bold tracking-[-0.02em]">"{track.question}"</p>
                  <p className="mt-5 text-[15px] leading-relaxed text-muted">
                    <span className="font-medium text-fg">A strong answer covers </span>
                    {track.strongAnswer}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
