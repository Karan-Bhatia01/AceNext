import type { ReactNode } from 'react'

/** Two-column section row used by Profile and Settings pages. */
export function SectionBlock({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-line py-10 md:grid-cols-[240px_1fr]">
      <div>
        <h2 className="text-[17px] font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  )
}
