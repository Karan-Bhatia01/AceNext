import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { EASE } from '../components/motion'

type Scene = { role: string; question: string; answer: string; marked: string; followUp: string }

const SCENES: Scene[] = [
  {
    role: 'Backend Engineer at Acme Pay',
    question: 'Your resume says you cut API latency at Zeta from 900 ms to 200 ms. What did you change first?',
    answer: 'We cached the account lookups in Redis and moved PDF generation into a background job, so requests stopped waiting on it.',
    marked: 'cached',
    followUp: 'How did you stop the cached balances from going stale after a payment?',
  },
  {
    role: 'Data Analyst at Northwind',
    question: 'Tell me about a time your analysis changed a decision.',
    answer: 'The team wanted to shorten the free trial, but users who reached day five converted three times better, so we improved onboarding instead.',
    marked: 'five',
    followUp: 'How did you check the day-five effect wasn\'t just your most motivated users?',
  },
  {
    role: 'Frontend Engineer at Lumen Labs',
    question: 'How would you make a slow dashboard feel fast?',
    answer: 'I would measure first, show the key numbers straight away, and load the heavy charts in the background.',
    marked: 'measure',
    followUp: 'What would you measure, and which number would tell you it worked?',
  },
]

const ANSWER_START = 1.3 // seconds after a scene appears
const WORD_GAP = 0.09
const HOLD_AFTER_FOLLOW_UP = 3.4
const BARS = [10, 18, 28, 16, 34, 22, 40, 26, 14, 30, 38, 20, 12, 24, 36, 18, 28, 40, 22, 14]
const PHASE_LABEL = { asking: 'Asking', listening: 'Listening', following: 'Following up' }

type Phase = keyof typeof PHASE_LABEL

function timings(scene: Scene) {
  const followAt = ANSWER_START + scene.answer.split(' ').length * WORD_GAP + 0.5
  return { followAt, nextAt: followAt + HOLD_AFTER_FOLLOW_UP }
}

/**
 * The hero's product shot: a live interview window that plays three short exchanges on a
 * loop. It pauses while off screen, and scrolling tilts it upright.
 */
export function InterviewDemo() {
  const frame = useRef<HTMLDivElement>(null)
  const inView = useInView(frame, { amount: 0.3 })
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('asking')
  const scene = SCENES[index]

  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'center center'] })
  const rotateX = useTransform(scrollYProgress, [0, 1], [14, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.93, 1])

  function showScene(next: number) {
    setIndex(next)
    setPhase('asking')
  }

  useEffect(() => {
    if (!inView || reduceMotion) return
    const { followAt, nextAt } = timings(SCENES[index])
    const timers = [
      setTimeout(() => setPhase('listening'), ANSWER_START * 1000),
      setTimeout(() => setPhase('following'), followAt * 1000),
      setTimeout(() => {
        setIndex((index + 1) % SCENES.length)
        setPhase('asking')
      }, nextAt * 1000),
    ]
    return () => timers.forEach(clearTimeout)
  }, [index, inView, reduceMotion])

  const shownPhase = reduceMotion ? 'following' : phase

  return (
    <div ref={frame} className="mx-auto mt-20 max-w-5xl px-6" style={{ perspective: 1600 }}>
      <motion.div
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.1, delay: 0.5, ease: EASE }}
        style={reduceMotion ? undefined : { rotateX, scale, transformOrigin: 'center top' }}
        className="overflow-hidden rounded-t-[30px] border border-b-0 border-line bg-raised shadow-[0_0_0_6px_var(--panel),0_70px_120px_-60px_rgb(0_0_0/0.45)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-3.5 text-[13px] text-muted">
          <AnimatePresence mode="wait">
            <motion.span key={scene.role} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {scene.role}
            </motion.span>
          </AnimatePresence>
          <div className="flex items-center gap-1.5">
            {SCENES.map((s, i) => (
              <button
                key={s.role}
                type="button"
                onClick={() => showScene(i)}
                aria-label={`Show example ${i + 1}`}
                aria-current={i === index}
                className="flex h-6 items-center px-0.5"
              >
                <span className={`block h-1.5 rounded-full transition-all duration-500 ${i === index ? 'w-6 bg-fg' : 'w-1.5 bg-line'}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-8 p-6 sm:p-10">
          <div className="min-h-[340px] min-w-0 flex-[999_1_440px]">
            <AnimatePresence mode="wait">
              <motion.div key={index} exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }} transition={{ duration: 0.35 }}>
                <motion.h2
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
                  className="text-[clamp(22px,2.6vw,32px)] leading-[1.18] font-bold tracking-[-0.02em]"
                >
                  {scene.question}
                </motion.h2>

                <div className="mt-7 flex items-center gap-4">
                  <div aria-hidden="true" className="flex h-9 items-center gap-1">
                    {BARS.map((height, i) => (
                      <motion.span
                        key={i}
                        className="block w-[3px] rounded-full bg-accent"
                        style={{ height }}
                        animate={{ scaleY: [0.3, 1, 0.3] }}
                        transition={{ duration: shownPhase === 'asking' ? 0.8 : 1.4, repeat: Infinity, delay: i * 0.06, ease: 'easeInOut' }}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-muted">{PHASE_LABEL[shownPhase]}</span>
                </div>

                <p className="mt-6 text-[18px] leading-relaxed">
                  {scene.answer.split(' ').map((word, i) => (
                    <motion.span
                      key={i}
                      initial={reduceMotion ? false : { opacity: 0, filter: 'blur(6px)' }}
                      animate={{ opacity: 1, filter: 'blur(0px)' }}
                      transition={{ duration: 0.35, delay: ANSWER_START + i * WORD_GAP }}
                      className={word.startsWith(scene.marked) ? 'underline decoration-accent decoration-2 underline-offset-[6px]' : undefined}
                    >
                      {word}{' '}
                    </motion.span>
                  ))}
                </p>

                <AnimatePresence>
                  {shownPhase === 'following' && (
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, ease: EASE }}
                      className="mt-6 border-l-2 border-accent pl-4"
                    >
                      <p className="text-[13px] font-medium text-accent">Follow-up, from what you just said</p>
                      <p className="mt-1.5 text-[17px] leading-snug">{scene.followUp}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-2.5">
            <div className="relative flex aspect-[4/5] items-end justify-center overflow-hidden rounded-2xl bg-panel">
              <svg width="70%" viewBox="0 0 180 160" aria-hidden="true" className="fill-line">
                <circle cx="90" cy="62" r="34" />
                <path d="M20 160 C 24 112, 156 112, 160 160 Z" />
              </svg>
              <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-bg/80 px-2.5 py-1 text-[11px] font-medium backdrop-blur">
                <span className="size-1.5 rounded-full bg-danger" /> Live
              </span>
            </div>
            <p className="text-[13px] text-muted">Analysed on your device. Never uploaded.</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
