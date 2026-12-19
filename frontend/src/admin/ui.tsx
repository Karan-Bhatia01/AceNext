import { ChevronDown, ChevronLeft, ChevronRight, Loader2, Search, type LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode, Ref } from 'react'

// The admin's building blocks, styled like the rest of the app.

const VARIANTS = {
  primary: 'bg-fg text-bg hover:opacity-85',
  accent: 'bg-accent text-on-accent hover:brightness-110',
  secondary: 'border border-line bg-raised hover:bg-panel',
  ghost: 'text-muted hover:bg-panel hover:text-fg',
  danger: 'text-danger hover:bg-danger/10',
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof VARIANTS
  size?: 'sm' | 'md'
  loading?: boolean
  icon?: LucideIcon
  ref?: Ref<HTMLButtonElement>
}

export function Button({ variant = 'secondary', size = 'md', loading, icon: Icon, children, className = '', disabled, ...props }: ButtonProps) {
  const sizing = size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm'
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-45 ${sizing} ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : Icon && <Icon size={15} />}
      {children}
    </button>
  )
}

export const fieldClass =
  'w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-muted transition focus:border-accent focus:ring-4 focus:ring-soft focus:outline-none disabled:opacity-60'

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  )
}

export function Select({ className = '', children, ...props }: ComponentProps<'select'>) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <select className={`${fieldClass} cursor-pointer appearance-none pr-9`} {...props}>
        {children}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <Search size={15} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${fieldClass} pl-10`} />
    </div>
  )
}

/** A row of options where one is chosen, like a filter. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex w-fit shrink-0 rounded-full bg-panel p-1 ring-1 ring-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap transition ${value === option.value ? 'bg-raised font-medium text-fg shadow-sm ring-1 ring-line' : 'text-muted hover:text-fg'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-2xl border border-line bg-raised p-5 sm:p-6 ${className}`}>{children}</section>
}

export function CardTitle({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[16px] font-semibold tracking-tight">{title}</h2>
        {text && <p className="mt-0.5 text-[13px] text-muted">{text}</p>}
      </div>
      {action}
    </div>
  )
}

const TONES = {
  neutral: 'bg-panel text-muted ring-line',
  accent: 'bg-soft text-accent ring-accent/20',
  green: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
  amber: 'bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-400',
  red: 'bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400',
  violet: 'bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-300',
}
export type Tone = keyof typeof TONES

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${TONES[tone]}`}>{children}</span>
}

export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-panel ring-1 ring-line">
        <Icon size={19} className="text-muted" />
      </span>
      <p className="mt-4 font-medium">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13px] text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Grey placeholder rows shown while a list loads. */
export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-panel" style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  )
}

export function ErrorLine({ text, retry }: { text: string; retry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-danger">
      {text}
      <Button size="sm" variant="ghost" onClick={retry}>
        Try again
      </Button>
    </div>
  )
}

/** Previous / next for lists that load 25 (or `size`) at a time. */
export function Pager({ page, setPage, count, size = 25 }: { page: number; setPage: (page: number) => void; count?: number; size?: number }) {
  if (page === 1 && count !== size) return null
  return (
    <div className="flex items-center justify-end gap-2 pt-2 text-[13px] text-muted">
      <Button size="sm" variant="ghost" icon={ChevronLeft} disabled={page === 1} onClick={() => setPage(page - 1)}>
        Previous
      </Button>
      <span className="tabular-nums">Page {page}</span>
      <Button size="sm" variant="ghost" disabled={count !== size} onClick={() => setPage(page + 1)}>
        Next
        <ChevronRight size={15} />
      </Button>
    </div>
  )
}

/** A divided list; each child is one row. */
export function Rows({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-line">{children}</div>
}
