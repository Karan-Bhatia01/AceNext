import { motion } from 'framer-motion'

const QUESTIONS = [
  'Walk me through a project you are proud of',
  'How would you design a URL shortener?',
  'Tell me about a time you failed',
  'Why this company?',
  'What happens when you type a URL into a browser?',
  'How do you handle a disagreement in your team?',
  'Explain a trade-off you made recently',
  'What would you do in your first 90 days?',
]

/** A slow, endless line of the kinds of questions people practise. */
export function QuestionTicker() {
  const loop = [...QUESTIONS, ...QUESTIONS] // two copies, so sliding by half loops seamlessly

  return (
    <section aria-label="Examples of questions you can practise" className="overflow-hidden border-y border-line py-7 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <motion.ul
        className="flex w-max items-center gap-10"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 70, ease: 'linear', repeat: Infinity }}
      >
        {loop.map((question, i) => (
          <li key={i} aria-hidden={i >= QUESTIONS.length} className="flex items-center gap-10 whitespace-nowrap font-display text-[26px] font-medium tracking-[-0.01em] text-muted">
            {question}
            <span className="size-1.5 rounded-full bg-accent" />
          </li>
        ))}
      </motion.ul>
    </section>
  )
}
