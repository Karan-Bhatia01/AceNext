import { motion } from 'framer-motion'
import { EASE } from '../../components/motion'

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="mb-10"
    >
      <h1 className="text-[38px] leading-tight font-extrabold tracking-[-0.035em] sm:text-[46px]">{title}</h1>
      {subtitle && <p className="mt-2 text-[16px] text-muted">{subtitle}</p>}
    </motion.header>
  )
}
