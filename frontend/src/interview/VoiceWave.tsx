import { motion } from 'framer-motion'
import type { Phase } from './useInterviewRoom'

const BAR_COUNT = 40
// A fixed, natural-looking spread of bar heights, tallest in the middle.
const SHAPE = Array.from({ length: BAR_COUNT }, (_, i) => 0.35 + 0.65 * Math.sin((Math.PI * (i + 0.5)) / BAR_COUNT) * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.7))))

/**
 * The room's centrepiece. Speaking: the interviewer's voice ripples. Listening: the bars follow
 * your microphone. Thinking: a quiet pulse.
 */
export function VoiceWave({ phase, micLevel }: { phase: Phase; micLevel: number }) {
  return (
    <div aria-hidden="true" className="flex h-24 items-center justify-center gap-[5px]">
      {SHAPE.map((height, i) => {
        if (phase === 'speaking') {
          return (
            <motion.span
              key={i}
              className="block h-full w-1 rounded-full bg-accent"
              animate={{ scaleY: [0.15, height, 0.15] }}
              transition={{ duration: 0.9 + (i % 5) * 0.12, repeat: Infinity, delay: i * 0.03, ease: 'easeInOut' }}
            />
          )
        }
        if (phase === 'listening') {
          return (
            <motion.span
              key={i}
              className="block h-full w-1 rounded-full bg-fg"
              animate={{ scaleY: 0.06 + Math.min(1, micLevel * 1.6) * height }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            />
          )
        }
        return (
          <motion.span
            key={i}
            className="block h-full w-1 rounded-full bg-line"
            animate={{ scaleY: [0.06, 0.16, 0.06] }}
            transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.025, ease: 'easeInOut' }}
          />
        )
      })}
    </div>
  )
}
