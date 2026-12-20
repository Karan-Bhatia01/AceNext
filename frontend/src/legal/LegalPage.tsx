import type { ReactNode } from 'react'
import { PageSheet } from '../components/PageSheet'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'

const LAST_UPDATED = '4 December 2026'

/** Shared layout for Terms, Privacy and Cookies. Styles the headings, paragraphs and lists inside. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageSheet>
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-6 py-20">
          <p className="mb-8 rounded-2xl border border-warn/40 bg-warn/10 px-5 py-4 text-sm leading-relaxed">
            Draft. This document has not been reviewed by a lawyer yet and will be finalised before AceNext launches publicly.
          </p>
          <h1 className="text-[48px] leading-tight font-extrabold tracking-[-0.035em]">{title}</h1>
          <p className="mt-3 text-sm text-muted">Last updated {LAST_UPDATED}</p>
          <article className="mt-12 text-[16px] leading-relaxed text-muted [&_a]:text-fg [&_a]:underline [&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:tracking-[-0.02em] [&_h2]:text-fg [&_li]:mt-2 [&_p]:mt-4 [&_strong]:text-fg [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6">
            {children}
          </article>
        </main>
      </PageSheet>
      <SiteFooter />
    </>
  )
}
