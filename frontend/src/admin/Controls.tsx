import type { ReactNode } from 'react'
export function Pager({
  page,
  setPage,
  count,
  size = 25,
}: {
  page: number
  setPage: (p: number) => void
  count?: number
  size?: number
}) {
  return page === 1 && count !== size ? null : (
    <div className="flex items-center gap-3">
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      Page {page}
      <button disabled={count !== size} onClick={() => setPage(page + 1)}>
        Next
      </button>
    </div>
  )
}
export function Filter({
  values,
  value,
  onChange,
  label,
}: {
  values: string[]
  value: string
  onChange: (s: string) => void
  label: string
}) {
  return (
    <select value={value} aria-label={label} onChange={(e) => onChange(e.target.value)}>
      {values.map((v) => (
        <option key={v} value={v}>
          {v === 'all' ? 'All ' + label : v}
        </option>
      ))}
    </select>
  )
}
export function Card({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-raised p-5 space-y-4 min-w-0">
      {children}
    </section>
  )
}
