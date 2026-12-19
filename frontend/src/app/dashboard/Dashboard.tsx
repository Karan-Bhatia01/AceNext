import { ArrowUpRight, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Community from '../../admin/Community'
import { Segmented } from '../../components/Segmented'
import type { InterviewSummary } from '../../lib/types'
import { ScoreTrend } from './ScoreTrend'

type StageId = 'saved' | 'ready' | 'live' | 'completed' | 'focus'
type ViewMode = 'board' | 'list' | 'trend'

type PracticeCard = {
  id: string
  stage: StageId
  company: string
  role: string
  meta: string
  to: string
  accentDot?: boolean
}

const COLUMNS: { id: StageId; title: string; emptyText: string }[] = [
  { id: 'saved', title: 'Saved roles', emptyText: 'Job descriptions you save appear here.' },
  { id: 'ready', title: 'Ready', emptyText: 'Configured interviews wait here.' },
  { id: 'live', title: 'In progress', emptyText: 'Paused sessions you can resume appear here.' },
  { id: 'completed', title: 'Practised', emptyText: 'Completed sessions and scores land here.' },
  { id: 'focus', title: 'Needs focus', emptyText: 'Low-scoring areas to retry show up here.' },
]

// Static preview items showing how AceNext tracks practice across stages.
const STATIC_CARDS: PracticeCard[] = [
  {
    id: 'c1',
    stage: 'ready',
    company: 'Acme Pay',
    role: 'Backend Engineer',
    meta: '5 min · Mixed · Voice',
    to: '/app/interviews/new',
  },
  {
    id: 'c2',
    stage: 'ready',
    company: 'Northwind',
    role: 'Data Analyst',
    meta: '3 min · Behavioural · Voice',
    to: '/app/interviews/new',
  },
  {
    id: 'c3',
    stage: 'live',
    company: 'Lumen Labs',
    role: 'Frontend Engineer',
    meta: 'Paused · 2m left',
    to: '/app/history',
    accentDot: true,
  },
  {
    id: 'c4',
    stage: 'completed',
    company: 'Linear',
    role: 'Product Engineer',
    meta: '4.5 / 5 · 132 wpm',
    to: '/app/history',
  },
  {
    id: 'c5',
    stage: 'completed',
    company: 'Zeta',
    role: 'Software Engineer',
    meta: '4.3 / 5 · 138 wpm',
    to: '/app/history',
  },
  {
    id: 'c6',
    stage: 'completed',
    company: 'Stripe',
    role: 'API Engineer',
    meta: '4.0 / 5 · 145 wpm',
    to: '/app/history',
  },
  {
    id: 'c7',
    stage: 'completed',
    company: 'Razorpay',
    role: 'Backend Intern',
    meta: '3.8 / 5 · Typed',
    to: '/app/history',
  },
  {
    id: 'c8',
    stage: 'focus',
    company: 'Flipkart',
    role: 'SDE Intern',
    meta: 'Specificity 2/5 · 7 fillers',
    to: '/app/interviews/new',
    accentDot: true,
  },
]

const STATIC_TREND: InterviewSummary[] = [
  {
    id: 't4',
    status: 'completed',
    created_at: '2026-12-16T10:00:00Z',
    settings: { kind: 'mixed', duration_minutes: 5, difficulty: 'standard', mode: 'voice', voice_id: null },
    role: 'Product Engineer',
    company: 'Linear',
    overall: 4.5,
    scores: { relevance: 5, specificity: 4, structure: 4.5 },
  },
  {
    id: 't3',
    status: 'completed',
    created_at: '2026-12-12T10:00:00Z',
    settings: { kind: 'technical', duration_minutes: 5, difficulty: 'standard', mode: 'voice', voice_id: null },
    role: 'Software Engineer',
    company: 'Zeta',
    overall: 4.3,
    scores: { relevance: 4.5, specificity: 4, structure: 4.5 },
  },
  {
    id: 't2',
    status: 'completed',
    created_at: '2026-12-08T10:00:00Z',
    settings: { kind: 'technical', duration_minutes: 5, difficulty: 'tough', mode: 'voice', voice_id: null },
    role: 'API Engineer',
    company: 'Stripe',
    overall: 4.0,
    scores: { relevance: 4, specificity: 4, structure: 4 },
  },
  {
    id: 't1',
    status: 'completed',
    created_at: '2026-12-04T10:00:00Z',
    settings: { kind: 'mixed', duration_minutes: 3, difficulty: 'warm-up', mode: 'text', voice_id: null },
    role: 'Backend Intern',
    company: 'Razorpay',
    overall: 3.8,
    scores: { relevance: 4, specificity: 3.5, structure: 4 },
  },
]

function CompanyMark({ name }: { name: string }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-line bg-panel text-xs font-bold text-fg">
      {name.charAt(0).toUpperCase()}
    </span>
  )
}

export default function Dashboard() {
  const [view, setView] = useState<ViewMode>('board')
  const [search, setSearch] = useState('')
  const [needsFocusOnly, setNeedsFocusOnly] = useState(false)

  const needle = search.trim().toLowerCase()
  const attentionCount = STATIC_CARDS.filter((c) => c.stage === 'live' || c.stage === 'focus').length

  const visibleCards = STATIC_CARDS.filter((card) => {
    if (needsFocusOnly && card.stage !== 'live' && card.stage !== 'focus') return false
    if (!needle) return true
    return `${card.company} ${card.role} ${card.meta}`.toLowerCase().includes(needle)
  })

  return (
    <div className="flex h-full flex-col px-5 py-6 sm:px-7">
      <Community />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">Practice Tracker</h1>
          <span className="text-xs text-muted">Sample board</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative block">
            <span className="sr-only">Search roles or companies</span>
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search companies or roles"
              className="w-56 rounded-xl border border-line bg-bg py-2 pr-3 pl-9 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none sm:w-64"
            />
          </label>
          <Link
            to="/app/interviews/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-fg px-3.5 py-2 text-sm font-medium text-bg transition hover:opacity-85"
          >
            <Plus size={15} />
            New interview
          </Link>
        </div>
      </header>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Segmented
          label="Dashboard view"
          value={view}
          onChange={setView}
          options={[
            { value: 'board', label: 'Board' },
            { value: 'list', label: 'List' },
            { value: 'trend', label: 'Score trend' },
          ]}
        />

        <button
          type="button"
          onClick={() => setNeedsFocusOnly((prev) => !prev)}
          aria-pressed={needsFocusOnly}
          className={`rounded-2xl border px-4 py-2.5 text-sm font-medium transition-colors ${
            needsFocusOnly ? 'border-fg bg-raised text-fg shadow-sm' : 'border-line bg-panel text-muted hover:text-fg'
          }`}
        >
          Needs attention · {attentionCount}
        </button>
      </div>

      {view === 'board' && (
        <div className="mt-5 flex flex-1 gap-3.5 overflow-x-auto pb-4">
          {COLUMNS.map((column) => {
            const cards = visibleCards.filter((c) => c.stage === column.id)
            return (
              <section
                key={column.id}
                aria-label={column.title}
                className="flex min-h-[540px] w-[260px] shrink-0 flex-col rounded-2xl border border-line bg-panel p-3"
              >
                <div className="mb-3 flex items-center gap-2 px-1">
                  <h2 className="font-sans text-[14px] font-semibold text-fg">{column.title}</h2>
                  <span className="rounded-md border border-line bg-raised px-1.5 py-0.5 text-xs font-medium text-muted">
                    {cards.length}
                  </span>
                </div>

                {cards.length === 0 ? (
                  <div className="rounded-xl border border-line bg-raised/60 px-4 py-5 text-center text-xs leading-relaxed text-muted">
                    {column.emptyText}
                  </div>
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {cards.map((card) => (
                      <li key={card.id}>
                        <Link
                          to={card.to}
                          className="group block rounded-xl border border-line bg-raised p-3.5 transition hover:border-muted"
                        >
                          <div className="flex items-start gap-2.5">
                            <CompanyMark name={card.company} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-sm font-semibold text-fg">{card.company}</p>
                                {card.accentDot && <span className="size-1.5 shrink-0 rounded-full bg-accent" />}
                              </div>
                              <p className="truncate text-xs text-muted">{card.role}</p>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between text-xs text-muted">
                            <span>{card.meta}</span>
                            <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                {column.id === 'ready' && (
                  <Link
                    to="/app/interviews/new"
                    className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2.5 text-xs font-medium text-muted transition hover:border-muted hover:text-fg"
                  >
                    <Plus size={13} />
                    Set up interview
                  </Link>
                )}
              </section>
            )
          })}
        </div>
      )}

      {view === 'list' && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-raised">
          {visibleCards.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-muted">No sessions match your filter.</p>
          ) : (
            <ul className="divide-y divide-line">
              {visibleCards.map((card) => {
                const stageTitle = COLUMNS.find((col) => col.id === card.stage)?.title ?? card.stage
                return (
                  <li key={card.id}>
                    <Link to={card.to} className="group flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-panel">
                      <div className="flex min-w-0 items-center gap-3">
                        <CompanyMark name={card.company} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{card.company} — {card.role}</p>
                          <p className="truncate text-xs text-muted">{card.meta}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="rounded-lg border border-line bg-panel px-2.5 py-1 text-xs text-muted">{stageTitle}</span>
                        <ArrowUpRight size={14} className="text-muted group-hover:text-fg" />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      {view === 'trend' && (
        <div className="mt-5 rounded-2xl border border-line bg-raised p-6 sm:p-8">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-[18px] font-bold tracking-[-0.015em]">Overall score over time</h2>
            <p className="text-xs text-muted">{STATIC_TREND.length} scored sessions</p>
          </div>
          <ScoreTrend interviews={STATIC_TREND} />
        </div>
      )}
    </div>
  )
}
