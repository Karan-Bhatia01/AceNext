import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { useRef } from 'react'
import { sectionText } from './styles'

const STATEMENT = 'Your camera never leaves your device.'

function Word({ text, progress, range }: { text: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.12, 1])
  return <motion.span style={{ opacity }}>{text} </motion.span>
}

/** The statement lights up word by word as you scroll past it. */
export function PrivacyStatement() {
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start 0.8', 'start 0.2'] })
  const words = STATEMENT.split(' ')

  return (
    <section id="privacy" ref={section} className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-5xl px-6 py-40 text-center">
        <h2 className="text-[clamp(44px,7vw,96px)] leading-[0.95] font-extrabold tracking-[-0.045em]">
          {words.map((word, i) => (
            <Word key={i} text={word} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
          ))}
        </h2>
        <p className={`${sectionText} mx-auto max-w-[34em]`}>
          Whether you are facing the screen and in frame is measured inside your browser. Only the numbers are saved, never the video.
        </p>
      </div>
    </section>
  )
}
