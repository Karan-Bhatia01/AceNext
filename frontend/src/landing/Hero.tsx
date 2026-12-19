import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { EASE } from '../components/motion'
import { SectionLink } from '../components/SectionLink'
import { primaryButton, secondaryButton } from '../components/styles'
import { InterviewDemo } from './InterviewDemo'

const HEADLINE = ['Interviews,', 'rehearsed.']

/** As you scroll away, the headline drifts up and fades while the demo rises to meet you. */
function useHeroParallax(section: RefObject<HTMLElement | null>) {
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] })
  const textY = useTransform(scrollYProgress, [0, 1], [0, -120])
  const textOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0])
  const demoY = useTransform(scrollYProgress, [0, 1], [0, -60])
  const demoScale = useTransform(scrollYProgress, [0, 1], [1, 1.04])

  return {
    text: reduceMotion ? undefined : { y: textY, opacity: textOpacity },
    demo: reduceMotion ? undefined : { y: demoY, scale: demoScale },
  }
}

export function Hero() {
  const section = useRef<HTMLElement>(null)
  const parallax = useHeroParallax(section)

  return (
    <section ref={section} className="grid-paper relative overflow-hidden [mask-image:linear-gradient(to_bottom,black_88%,transparent)]">
      <motion.div style={parallax.text} className="mx-auto max-w-6xl px-6 pt-20 text-center sm:pt-28">
        <h1 className="text-[clamp(56px,10vw,132px)] leading-[0.92] font-extrabold tracking-[-0.045em]">
          {HEADLINE.map((word, i) => (
            <span key={word} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: '110%', rotate: 4 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ duration: 1, delay: 0.1 + i * 0.12, ease: EASE }}
              >
                {word}&nbsp;
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
          className="mx-auto mt-7 max-w-[32em] text-[clamp(17px,1.6vw,20px)] leading-relaxed text-muted"
        >
          An interview school that listens. Practise out loud with an AI interviewer that reads your resume, hears every
          answer, and asks the follow-up a real one would.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
        >
          <Link to="/signup" className={primaryButton}>Start a practice interview</Link>
          <SectionLink hash="#report" className={secondaryButton}>See a report card</SectionLink>
        </motion.div>
      </motion.div>

      <motion.div style={parallax.demo}>
        <InterviewDemo />
      </motion.div>
    </section>
  )
}
