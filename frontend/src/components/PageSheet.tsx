import type { ReactNode } from 'react'

/**
 * The page as a sheet with rounded bottom corners. It sits above the footer, so scrolling to
 * the end lifts it away and reveals the footer underneath.
 */
export function PageSheet({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 overflow-clip rounded-b-[36px] bg-bg shadow-[0_40px_80px_-40px_rgb(0_0_0/0.45)] sm:rounded-b-[48px] dark:border-b dark:border-line">
      {children}
    </div>
  )
}
