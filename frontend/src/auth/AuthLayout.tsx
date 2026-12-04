import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Logo } from '../components/Logo'
import { EASE } from '../components/motion'
import { ThemeToggle } from '../components/ThemeToggle'

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid-paper flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="w-full max-w-[420px] rounded-[28px] border border-line bg-raised p-8 shadow-[0_0_0_6px_var(--panel),0_40px_80px_-48px_rgb(0_0_0/0.45)] sm:p-10"
        >
          <h1 className="text-[32px] leading-tight font-extrabold tracking-[-0.03em]">{title}</h1>
          <p className="mt-2 text-[15px] text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </main>
    </div>
  )
}
