import { Link } from 'react-router-dom'

/** The mark: an "A" that doubles as an upward arrow, with a blue dot for the voice. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-fg" />
      <path
        d="M9.5 22.5 L16 9.5 L22.5 22.5"
        fill="none"
        className="stroke-bg"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="19.5" r="2.2" className="fill-accent" />
    </svg>
  )
}

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight">
      <LogoMark />
      AceNext
    </Link>
  )
}
