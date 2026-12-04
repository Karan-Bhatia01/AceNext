import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert, CircleCheck } from 'lucide-react'

/** An error or success line under a form. Animates in and out. */
export function FormMessage({ error, success }: { error?: string; success?: string }) {
  const text = error || success
  return (
    <AnimatePresence>
      {text && (
        <motion.p
          role={error ? 'alert' : 'status'}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className={`flex items-start gap-2 overflow-hidden text-sm ${error ? 'text-danger' : 'text-accent'}`}
        >
          {error ? <CircleAlert size={16} className="mt-0.5 shrink-0" /> : <CircleCheck size={16} className="mt-0.5 shrink-0" />}
          {text}
        </motion.p>
      )}
    </AnimatePresence>
  )
}
