import { useState } from 'react'
import { Card, Filter, Pager } from './Controls'
import { date, send, useAction, useData, type User } from './shared'

type Bar = { name: string; count: number }
type Stats = {
  totals: {
    users: number
    registrations: number
    published: number
    reveals: number
    interviews: number
    completed: number
    active: number
    score: number | null
  }
  daily: { day: string; count: number }[]
  types: Bar[]
  engagement: Bar[]
  usage: { provider: string; unit: string; units: number; calls: number; usd: number | null }[]
}
function Bars({ title, items }: { title: string; items: Bar[] }) {
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <Card>
      <h2>{title}</h2>
      {!items.length && <small>No activity in this period.</small>}
      {items.map((item, i) => (
        <div key={i}>
          <div className="flex gap-3 justify-between">
            <span className="truncate" title={item.name}>
              {item.name}
            </span>
            <strong>{item.count}</strong>
          </div>
          <div className="bg-panel rounded-full mt-2">
            <div
              className="h-2 rounded-full bg-accent"
              style={{ width: (100 * item.count) / max + '%' }}
            />
          </div>
        </div>
      ))}
    </Card>
  )
}
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10)
export function Analytics() {
  const [end, setEnd] = useState(() => day(Date.now()))
  const [start, setStart] = useState(() => day(Date.now() - 29 * 86400000))
  const { data, state, reload } = useData<Stats>('/admin/analytics?start=' + start + '&end=' + end)
  const t = data?.totals
  const daily = new Map(data?.daily.map((i) => [i.day, i.count]))
  const max = Math.max(1, ...daily.values())
  const days = data
    ? Array.from({ length: 1 + (Date.parse(end) - Date.parse(start)) / 86400000 }, (_, i) =>
        day(Date.parse(start) + i * 86400000),
      )
    : []
  return (
    <>
      <div className="tools">
        <label>
          From (UTC)
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          Through
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <button className="self-end" onClick={reload}>
          Refresh
        </button>
      </div>
      {state}
      {t && data && (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {Object.entries({
              'Total users': t.users,
              'New registrations': t.registrations,
              'Active users': t.active,
              'Published now': t.published,
              Interviews: t.interviews,
              'Completion rate': t.interviews
                ? Math.round((100 * t.completed) / t.interviews) + '%'
                : '—',
              'Average score': t.score === null ? '—' : t.score + ' / 5',
              'Answers revealed': t.reveals,
            }).map(([label, value]) => (
              <div key={label} className="bg-raised border border-line rounded-2xl p-4">
                <small>{label}</small>
                <div className="text-2xl font-semibold mt-1">{value}</div>
              </div>
            ))}
          </div>
          <Card>
            <h2>Daily registrations</h2>
            <div className="flex items-end gap-px h-40 border-b border-line">
              {days.map((d) => (
                <div
                  className="flex-1 h-full flex items-end group relative"
                  key={d}
                  title={d + ' · ' + (daily.get(d) || 0)}
                >
                  <div
                    className="bg-accent rounded-t w-full"
                    style={{ height: (100 * (daily.get(d) || 0)) / max + '%' }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between">
              <small>{start}</small>
              <small>{end}</small>
            </div>
            <details>
              <summary>Daily counts</summary>
              <div className="max-h-48 overflow-y-auto">
                {days.map((d) => (
                  <div key={d}>
                    {d} · {daily.get(d) || 0}
                  </div>
                ))}
              </div>
            </details>
          </Card>
          <div className="grid lg:grid-cols-2 gap-4">
            <Bars title="Interview types" items={data.types} />
            <Bars title="Top questions by unique reveals" items={data.engagement} />
          </div>
          <Card>
            <h2>Provider usage</h2>
            <small>Successful requests only. Estimates use current configured rates.</small>
            {!data.usage.length && <p>No usage recorded.</p>}
            {data.usage.map((u) => (
              <div key={u.provider} className="row">
                <strong>{u.provider}</strong>
                {u.calls} calls · {u.units.toLocaleString()} {u.unit}
                <span>
                  {u.usd === null ? 'Rate unavailable' : '$' + u.usd.toFixed(4) + ' estimated'}
                </span>
              </div>
            ))}
          </Card>
          <small>
            Active users created an interview, participated in a turn or first revealed an answer during
            the period. Completion uses interviews created in the period. Scores use reports generated in
            the period.
          </small>
        </>
      )}
    </>
  )
}

export function People() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const list = useData<User[]>('/admin/users?' + new URLSearchParams({ q, status, page: String(page) }))
  const action = useAction()
  return (
    <Card>
      <div className="tools">
        <input
          type="search"
          placeholder="Search name or email"
          value={q}
          onChange={(e) => {
            setPage(1)
            setQ(e.target.value)
          }}
        />
        <Filter
          label="users"
          values={['all', 'active', 'suspended', 'eligible']}
          value={status}
          onChange={(v) => {
            setPage(1)
            setStatus(v)
          }}
        />
      </div>
      {action.info}
      {list.state}
      {list.data?.map((u) => {
        const verb = u.suspended ? 'Reactivate' : 'Suspend'
        return (
          <div key={u.id} className="row">
            <div>
              <strong>{u.full_name || 'Unnamed account'}</strong>
              <p>{u.email}</p>
              <small>
                Joined {date(u.created_at)} · {u.interviews} interviews
              </small>
            </div>
            <div className="tools">
              <span className={u.suspended ? 'text-danger' : 'text-muted'}>
                {u.is_admin ? 'Admin' : u.suspended ? 'Suspended' : 'Active'}
              </span>
              {!u.is_admin && (
                <button
                  disabled={action.busy}
                  onClick={() => {
                    if (confirm(verb + ' ' + u.email + '?'))
                      void action.run(async () => {
                        await send('/admin/users/' + u.id, { suspended: !u.suspended }, 'PATCH')
                        list.reload()
                      })
                  }}
                >
                  {verb}
                </button>
              )}
            </div>
          </div>
        )
      })}
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </Card>
  )
}
type Issue = {
  id: string
  category: string
  message: string
  severity: string
  status: string
  created_at: string
}
const states = ['open', 'in progress', 'resolved']
export function Issues() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const list = useData<Issue[]>('/admin/issues?status=' + encodeURIComponent(status) + '&page=' + page)
  const action = useAction()
  return (
    <Card>
      <div className="tools">
        <Filter
          label="issues"
          values={['all', ...states]}
          value={status}
          onChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
        />
        <button onClick={list.reload}>Refresh</button>
      </div>
      {action.info}
      {list.state}
      {list.data?.map((i) => (
        <div className="row" key={i.id}>
          <div>
            <strong>{i.category}</strong> ·{' '}
            <span className={i.severity === 'high' ? 'text-danger' : 'text-muted'}>{i.severity}</span>
            <p className="whitespace-pre-wrap">{i.message}</p>
            <small>{date(i.created_at)}</small>
          </div>
          <Filter
            label="status"
            values={states}
            value={i.status}
            onChange={(status) =>
              action.run(async () => {
                await send('/admin/issues/' + i.id, { status }, 'PATCH')
                list.reload()
              })
            }
          />
        </div>
      ))}
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </Card>
  )
}
export function Audit() {
  const [page, setPage] = useState(1)
  const list = useData<
    { id: number; actor: string; action: string; target: string; created_at: string }[]
  >('/admin/audit?page=' + page)
  return (
    <Card>
      <h2>Administrator activity</h2>
      {list.state}
      {list.data?.map((i) => (
        <div className="row" key={i.id}>
          <div>
            <strong>{i.action}</strong>
            <p>{i.target}</p>
            <small>Admin {i.actor}</small>
          </div>
          <small>{date(i.created_at)}</small>
        </div>
      ))}
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </Card>
  )
}
