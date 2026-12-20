import { motion } from 'framer-motion'
import { EASE } from './motion'

const word = {
  hidden: { y: '105%', opacity: 0 },
  shown: { y: '0%', opacity: 1, transition: { duration: 0.85, ease: EASE } },
}

/**
 * A heading that rises in word by word the first time it scrolls into view.
 * Screen readers get the plain sentence; the animated words are hidden from them.
 */
export function TextReveal({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden="true"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: '-80px' }}
        variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.06, delayChildren: delay } } }}
      >
        {text.split(' ').map((part, i) => (
          <span key={i} className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
            <motion.span className="inline-block" variants={word}>
              {part}&nbsp;
            </motion.span>
          </span>
        ))}
      </motion.span>
    </>
  )
}
