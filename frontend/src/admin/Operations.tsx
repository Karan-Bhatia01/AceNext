import { Activity, ArrowDownRight, ArrowUpRight, ChevronDown, History, Users as UsersIcon } from 'lucide-react'
import { useState } from 'react'
import { ago, sentence, shortDate, useDebounced } from './format'
import { send, useData } from './shared'
import type { Analytics, AuditEntry, IssueGroup, IssueStatus, NamedCount, ServiceHealth, Totals, User, UserInterview } from './types'
import { useFeedback, useTask } from './useFeedback'
import { Badge, Button, Card, CardTitle, Empty, ErrorLine, Field, Pager, Rows, SearchBox, Segmented, Select, Skeleton, fieldClass, type Tone } from './ui'

const DAY_MS = 86_400_000
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/* ---------------------------------- Overview ---------------------------------- */

const HEALTH_DOT: Record<ServiceHealth['status'], string> = {
  ok: 'bg-emerald-500',
  warning: 'bg-amber-500',
  down: 'bg-red-500',
  off: 'bg-line',
}

function HealthStrip() {
  const health = useData<ServiceHealth[]>('/admin/health')
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {(health.data ?? []).map((service) => (
        <div key={service.name} className="rounded-2xl border border-line bg-raised p-4">
          <p className="flex items-center gap-2 font-medium">
            <span className={`size-2 rounded-full ${HEALTH_DOT[service.status]} ${service.status === 'down' ? 'animate-pulse' : ''}`} />
            {service.name}
          </p>
          <p className="mt-1 text-[13px] text-muted">{service.detail}</p>
        </div>
      ))}
      {health.loading && !health.data && <div className="col-span-full h-[74px] animate-pulse rounded-2xl bg-raised" />}
      {health.error && <div className="col-span-full"><ErrorLine text={health.error} retry={health.reload} /></div>}
    </div>
  )
}

// How a change is shown: counts as a percentage, the completion rate in points, the score as a plain difference.
type ChangeKind = 'percent' | 'points' | 'score'
type Metric = { label: string; value: (t: Totals) => number | null; format?: (n: number) => string; change?: ChangeKind }

const rate = (t: Totals) => (t.interviews ? Math.round((100 * t.completed) / t.interviews) : null)

const METRICS: Metric[] = [
  { label: 'Total users', value: (t) => t.users },
  { label: 'New sign-ups', value: (t) => t.registrations },
  { label: 'Active users', value: (t) => t.active },
  { label: 'Interviews', value: (t) => t.interviews },
  { label: 'Finished interviews', value: rate, format: (n) => n + '%', change: 'points' },
  { label: 'Average score', value: (t) => t.score, format: (n) => n.toFixed(1) + ' / 5', change: 'score' },
  { label: 'Answers viewed', value: (t) => t.reveals },
  { label: 'Questions live', value: (t) => t.published },
]

function Change({ now, before, kind = 'percent' }: { now: number | null; before: number | null; kind?: ChangeKind }) {
  if (now === null || before === null) return <span className="text-muted">No earlier data</span>
  const difference = kind === 'percent' ? (before ? ((now - before) / before) * 100 : now ? 100 : 0) : now - before
  if (Math.abs(difference) < 0.05) return <span className="text-muted">No change</span>
  const size = Math.abs(difference)
  const label = kind === 'percent' ? `${Math.round(size)}%` : kind === 'points' ? `${Math.round(size)} pts` : size.toFixed(1)
  const up = difference > 0
  const Arrow = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 ${up ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
      <Arrow size={13} />
      {label}
    </span>
  )
}

function Bars({ title, text, items, capitalize }: { title: string; text?: string; items: NamedCount[]; capitalize?: boolean }) {
  const max = Math.max(1, ...items.map((item) => item.count))
  return (
    <Card>
      <CardTitle title={title} text={text} />
      {!items.length && <p className="text-muted">Nothing in this period.</p>}
      <div className="flex flex-col gap-4">
        {items.map((item, i) => (
          <div key={i}>
            <div className="flex justify-between gap-3">
              <span className={`truncate ${capitalize ? 'capitalize' : ''}`} title={item.name ?? ''}>{item.name ?? 'Unknown'}</span>
              <span className="font-semibold tabular-nums">{item.count}</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-panel">
              <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: (100 * item.count) / max + '%' }} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function SignupChart({ start, end, daily }: { start: string; end: string; daily: Analytics['daily'] }) {
  const counts = new Map(daily.map((d) => [d.day, d.count]))
  const days = Array.from({ length: 1 + (Date.parse(end) - Date.parse(start)) / DAY_MS }, (_, i) => isoDay(Date.parse(start) + i * DAY_MS))
  const max = Math.max(1, ...counts.values())
  const total = daily.reduce((sum, d) => sum + d.count, 0)
  return (
    <Card>
      <CardTitle title="Sign-ups per day" text={`${total} in this period. Hover a bar for the day.`} />
      <div className="flex h-44 items-end gap-[2px] border-b border-line">
        {days.map((day) => {
          const count = counts.get(day) ?? 0
          return (
            <div key={day} className="group relative flex h-full flex-1 items-end">
              <div className={`w-full rounded-t-[3px] transition-colors ${count ? 'bg-accent/80 group-hover:bg-accent' : 'bg-line/60'}`} style={{ height: count ? `${Math.max(4, (100 * count) / max)}%` : '2px' }} />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 rounded-lg bg-fg px-2 py-1 text-xs whitespace-nowrap text-bg opacity-0 transition group-hover:opacity-100">
                {shortDate(day)} · {count}
              </span>
            </div>
          )
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>{shortDate(start)}</span>
        <span>{shortDate(end)}</span>
      </div>
    </Card>
  )
}

type Range = '7' | '30' | '90' | 'custom'

export function Overview() {
  const [now] = useState(() => Date.now()) // fixed when the page opens, so ranges don't shift mid-visit
  const today = isoDay(now)
  const [range, setRange] = useState<Range>('30')
  const [custom, setCustom] = useState({ start: isoDay(now - 29 * DAY_MS), end: today })
  const { start, end } = range === 'custom' ? custom : { start: isoDay(now - (Number(range) - 1) * DAY_MS), end: today }
  const valid = start <= end
  const stats = useData<Analytics>(valid ? `/admin/analytics?start=${start}&end=${end}` : null)
  const data = stats.data

  return (
    <>
      <HealthStrip />

      <div className="flex flex-wrap items-end gap-3">
        <Segmented<Range>
          label="Period"
          value={range}
          onChange={setRange}
          options={[
            { value: '7', label: '7 days' },
            { value: '30', label: '30 days' },
            { value: '90', label: '90 days' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
        {range === 'custom' && (
          <>
            <Field label="From">
              <input type="date" className={fieldClass} value={custom.start} max={today} onChange={(e) => setCustom({ ...custom, start: e.target.value })} />
            </Field>
            <Field label="To">
              <input type="date" className={fieldClass} value={custom.end} max={today} onChange={(e) => setCustom({ ...custom, end: e.target.value })} />
            </Field>
          </>
        )}
        {!valid && <p className="text-danger">The start date must be before the end date.</p>}
      </div>

      {stats.error && <ErrorLine text={stats.error} retry={stats.reload} />}
      {!data && stats.loading && <Skeleton rows={3} />}
      {data && (
        <div className={`flex flex-col gap-5 transition-opacity ${stats.loading ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {METRICS.map((metric) => {
              const now = metric.value(data.totals)
              return (
                <div key={metric.label} className="rounded-2xl border border-line bg-raised p-4">
                  <p className="text-[13px] text-muted">{metric.label}</p>
                  <p className="mt-1 font-display text-[28px] leading-tight font-extrabold tracking-[-0.03em] tabular-nums">
                    {now === null ? '–' : metric.format ? metric.format(now) : now.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs">
                    <Change now={now} before={metric.value(data.previous)} kind={metric.change} />
                    <span className="text-muted"> vs previous {range === 'custom' ? 'period' : `${range} days`}</span>
                  </p>
                </div>
              )
            })}
          </div>

          <SignupChart start={start} end={end} daily={data.daily} />

          <div className="grid gap-5 lg:grid-cols-2">
            <Bars title="Interview types" items={data.types} capitalize />
            <Bars title="Most viewed practice answers" text="How many members opened each answer." items={data.engagement} />
          </div>

          <Card>
            <CardTitle title="AI and speech usage" text="Successful calls only. Costs are estimates from the rates set in the backend." />
            {!data.usage.length && <p className="text-muted">No usage in this period.</p>}
            <Rows>
              {data.usage.map((u) => (
                <div key={u.provider + u.unit} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="font-medium">{u.provider}</span>
                  <span className="text-muted tabular-nums">
                    {u.calls.toLocaleString()} calls · {u.units.toLocaleString()} {u.unit}
                  </span>
                  <span className="tabular-nums">{u.usd === null ? <span className="text-muted">No rate set</span> : '$' + u.usd.toFixed(2)}</span>
                </div>
              ))}
            </Rows>
          </Card>
          <p className="text-xs text-muted">
            Days are counted in UTC. Active users started an interview, answered a question or opened a practice answer in the period.
          </p>
        </div>
      )}
    </>
  )
}

/* ------------------------------------ Users ------------------------------------ */

const STATUS_TONE: Record<string, Tone> = { completed: 'green', live: 'amber', ready: 'neutral' }

function UserInterviews({ userId }: { userId: string }) {
  const [page, setPage] = useState(1)
  const list = useData<UserInterview[]>(`/admin/users/${userId}/interviews?page=${page}`)
  if (list.error) return <ErrorLine text={list.error} retry={list.reload} />
  if (!list.data) return <Skeleton rows={2} />
  if (!list.data.length) return <p className="py-2 text-muted">No interviews yet.</p>
  return (
    <div className="rounded-xl bg-panel p-1 ring-1 ring-line">
      {list.data.map((interview) => (
        <div key={interview.id} className="flex flex-wrap items-center gap-3 rounded-lg px-3 py-2.5">
          <span className="min-w-0 flex-1 truncate">
            {interview.role || 'Untitled interview'}
            {interview.company && <span className="text-muted"> · {interview.company}</span>}
          </span>
          <Badge tone={STATUS_TONE[interview.status]}>{interview.status === 'ready' ? 'Not started' : sentence(interview.status)}</Badge>
          <span className="w-14 text-right tabular-nums">{interview.overall ?? '–'}<span className="text-muted">/5</span></span>
          <span className="w-24 text-right text-muted">{shortDate(interview.created_at)}</span>
        </div>
      ))}
      <Pager page={page} setPage={setPage} count={list.data.length} />
    </div>
  )
}

type UserFilter = 'all' | 'active' | 'suspended' | 'eligible'

export function People() {
  const [query, setQuery] = useState('')
  const q = useDebounced(query)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<UserFilter>('all')
  const [open, setOpen] = useState('')
  const list = useData<User[]>('/admin/users?' + new URLSearchParams({ q, status, page: String(page) }))
  const { confirm } = useFeedback()
  const task = useTask()

  async function toggleSuspension(user: User) {
    const suspending = !user.suspended
    const ok = await confirm({
      title: suspending ? `Suspend ${user.email}?` : `Reactivate ${user.email}?`,
      text: suspending ? 'They will be signed out of every page and see a "suspended" message until you reactivate them.' : 'They can use AceNext again straight away.',
      confirm: suspending ? 'Suspend' : 'Reactivate',
      danger: suspending,
    })
    if (!ok) return
    await task.run(
      user.id,
      async () => {
        await send('/admin/users/' + user.id, { suspended: suspending }, 'PATCH')
        list.reload()
      },
      suspending ? 'Account suspended' : 'Account reactivated',
    )
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setPage(1) }} placeholder="Search name or email" />
        <Segmented<UserFilter>
          label="Show"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1) }}
          options={[
            { value: 'all', label: 'Everyone' },
            { value: 'active', label: 'Active' },
            { value: 'suspended', label: 'Suspended' },
            { value: 'eligible', label: 'Subscribed' },
          ]}
        />
      </div>
      {list.error && <ErrorLine text={list.error} retry={list.reload} />}
      {!list.data && list.loading && <Skeleton />}
      {list.data?.length === 0 && <Empty icon={UsersIcon} title="No one matches" text="Try a different name, email or filter." />}
      <Rows>
        {list.data?.map((user) => (
          <div key={user.id} className="py-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-panel font-semibold uppercase ring-1 ring-line">
                {(user.full_name || user.email || '?')[0]}
              </span>
              <div className="min-w-0 flex-1 basis-48">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {user.full_name || 'No name'}
                  {user.is_admin && <Badge tone="violet">Admin</Badge>}
                  {user.suspended && <Badge tone="red">Suspended</Badge>}
                  {user.subscribed && <Badge tone="green">Subscribed</Badge>}
                </p>
                <p className="truncate text-[13px] text-muted">{user.email}</p>
              </div>
              <dl className="grid grid-cols-3 gap-6 text-[13px]">
                <div><dt className="text-muted">Interviews</dt><dd className="font-medium tabular-nums">{user.interviews}</dd></div>
                <div><dt className="text-muted">Avg score</dt><dd className="font-medium tabular-nums">{user.average_score ?? '–'}</dd></div>
                <div><dt className="text-muted">Last active</dt><dd className="font-medium whitespace-nowrap">{ago(user.last_active)}</dd></div>
              </dl>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setOpen(open === user.id ? '' : user.id)} aria-expanded={open === user.id}>
                  Interviews <ChevronDown size={14} className={`transition-transform ${open === user.id ? 'rotate-180' : ''}`} />
                </Button>
                {!user.is_admin && (
                  <Button size="sm" variant={user.suspended ? 'secondary' : 'danger'} loading={task.isBusy(user.id)} onClick={() => toggleSuspension(user)}>
                    {user.suspended ? 'Reactivate' : 'Suspend'}
                  </Button>
                )}
              </div>
            </div>
            <p className="mt-1 pl-13 text-xs text-muted">Joined {shortDate(user.created_at)}</p>
            {open === user.id && (
              <div className="mt-3">
                <UserInterviews userId={user.id} />
              </div>
            )}
          </div>
        ))}
      </Rows>
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </Card>
  )
}

/* ------------------------------------ Issues ----------------------------------- */

const CATEGORY_HELP: Record<string, string> = {
  AI: 'The AI service (Groq) refused or timed out. Usually its rate limit. If it keeps happening, check the Groq plan.',
  Speech: 'The voice service (ElevenLabs or AssemblyAI) failed. Check that those accounts have credit.',
  'Failed interview': 'A member hit an error during an interview. Look at the matching AI or Speech issue for the cause.',
  'Resume parsing': "A resume file couldn't be read. Usually a scanned or protected PDF.",
  API: 'A request to the app failed. If the same one repeats, the backend logs at that time show why.',
  Feedback: 'A member sent this from their dashboard.',
}
const CATEGORY_TONE: Record<string, Tone> = { AI: 'violet', Speech: 'amber', 'Failed interview': 'red', Feedback: 'green', API: 'neutral' }
const ISSUE_STATES: IssueStatus[] = ['open', 'in progress', 'resolved']

export function Issues() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<IssueStatus | 'all'>('open')
  const list = useData<IssueGroup[]>(`/admin/issues?status=${encodeURIComponent(status)}&page=${page}`)
  const task = useTask()

  function move(issue: IssueGroup, newStatus: IssueStatus) {
    const key = issue.category + issue.message + issue.status
    void task.run(
      key,
      async () => {
        await send('/admin/issues', { category: issue.category, message: issue.message, status: issue.status, new_status: newStatus }, 'PATCH')
        list.reload()
      },
      `Marked ${issue.count > 1 ? issue.count + ' issues' : 'issue'} ${newStatus}`,
    )
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented<IssueStatus | 'all'>
          label="Show"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1) }}
          options={[
            { value: 'open', label: 'Open' },
            { value: 'in progress', label: 'In progress' },
            { value: 'resolved', label: 'Resolved' },
            { value: 'all', label: 'All' },
          ]}
        />
        <Button size="sm" variant="ghost" loading={list.loading && !!list.data} onClick={list.reload}>
          Refresh
        </Button>
      </div>
      <p className="mb-2 text-[13px] text-muted">Identical issues are grouped. Changing the status changes the whole group.</p>
      {list.error && <ErrorLine text={list.error} retry={list.reload} />}
      {!list.data && list.loading && <Skeleton />}
      {list.data?.length === 0 && <Empty icon={Activity} title="Nothing here" text={status === 'open' ? 'No open issues. Everything is running smoothly.' : 'No issues with this status.'} />}
      <Rows>
        {list.data?.map((issue) => {
          const key = issue.category + issue.message + issue.status
          return (
            <div key={key} className="flex flex-wrap items-start gap-4 py-4">
              <div className="min-w-0 flex-1 basis-72">
                <p className="flex flex-wrap items-center gap-2">
                  <Badge tone={CATEGORY_TONE[issue.category] ?? 'neutral'}>{issue.category}</Badge>
                  {issue.severity === 'high' && <Badge tone="red">Serious</Badge>}
                  {issue.count > 1 && <span className="text-[13px] font-semibold tabular-nums">×{issue.count}</span>}
                  <span className="text-[13px] text-muted">Last {ago(issue.last_seen).toLowerCase()}</span>
                </p>
                <p className={`mt-2 whitespace-pre-wrap ${issue.category === 'Feedback' ? 'text-[15px]' : 'font-mono text-[13px]'}`}>{issue.message}</p>
                {CATEGORY_HELP[issue.category] && <p className="mt-1.5 text-[13px] text-muted">{CATEGORY_HELP[issue.category]}</p>}
                {issue.count > 1 && <p className="mt-1 text-xs text-muted">First seen {ago(issue.first_seen).toLowerCase()}</p>}
              </div>
              <Select
                aria-label="Status"
                className="w-36"
                value={issue.status}
                disabled={task.isBusy(key)}
                onChange={(e) => move(issue, e.target.value as IssueStatus)}
              >
                {ISSUE_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state[0].toUpperCase() + state.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
          )
        })}
      </Rows>
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </Card>
  )
}

/* ------------------------------------ Audit ------------------------------------ */

function describeTarget(entry: AuditEntry) {
  if (entry.action === 'Imported drafts') return `${entry.target} draft${entry.target === '1' ? '' : 's'}`
  if (entry.target_label) return entry.target_label
  return /^[0-9a-f-]{36}$/.test(entry.target) ? 'An item that was deleted later' : entry.target
}

export function Audit() {
  const [page, setPage] = useState(1)
  const list = useData<AuditEntry[]>('/admin/audit?page=' + page)
  return (
    <Card>
      {list.error && <ErrorLine text={list.error} retry={list.reload} />}
      {!list.data && list.loading && <Skeleton />}
      {list.data?.length === 0 && <Empty icon={History} title="No admin activity yet" />}
      <Rows>
        {list.data?.map((entry) => (
          <div key={entry.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3.5">
            <div className="min-w-0 flex-1 basis-72">
              <p>
                <span className="font-medium">{entry.action}</span>
                <span className="text-muted"> · </span>
                <span className="break-words">{describeTarget(entry)}</span>
              </p>
              <p className="text-[13px] text-muted">by {entry.actor_name ?? 'a removed admin'}</p>
            </div>
            <span className="text-[13px] whitespace-nowrap text-muted" title={new Date(entry.created_at).toLocaleString()}>
              {ago(entry.created_at)}
            </span>
          </div>
        ))}
      </Rows>
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </Card>
  )
}
