import { useState } from 'react'
import { Card, Pager } from './Controls'
import { date, send, useAction, useData, type User } from './shared'

type Campaign = {
  id: string
  subject: string
  body: string
  created_at: string
  total: number
  queued: number
  accepted: number
  failed: number
  skipped: number
}
type Delivery = {
  id: string
  provider_event: string | null
  user_id: string | null
  status: string
  provider_id: string | null
  attempts: number
  updated_at: string
}
function History({ id }: { id: string }) {
  const [page, setPage] = useState(1)
  const action = useAction()
  const list = useData<Delivery[]>('/admin/campaigns/' + id + '?page=' + page)
  return (
    <div>
      {action.info}
      {list.state}
      {list.data?.map((d, i) => (
        <div key={i} className="row">
          <div>
            {d.user_id || 'Deleted account'}
            <small>
              {d.provider_id} · {date(d.updated_at)}
            </small>
          </div>
          {d.provider_event ?? d.status} · {d.attempts} attempts
          {d.provider_id && (
            <button
              disabled={action.busy}
              onClick={() =>
                action.run(async () => {
                  await send('/admin/deliveries/' + d.id + '/refresh')
                  list.reload()
                })
              }
            >
              Check delivery
            </button>
          )}
        </div>
      ))}
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </div>
  )
}
export default function Campaigns() {
  const [page, setPage] = useState(1)
  const [history, setHistory] = useState(1)
  const [q, setQ] = useState('')
  const [everyone, setEveryone] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [preview, setPreview] = useState(false)
  const [id, setId] = useState(() => crypto.randomUUID())
  const [open, setOpen] = useState('')
  const users = useData<User[]>(
    '/admin/users?status=eligible&page=' + page + '&q=' + encodeURIComponent(q),
  )
  const campaigns = useData<Campaign[]>('/admin/campaigns?page=' + history)
  const action = useAction()
  const audience = everyone ? 'all eligible subscribers' : selected.length + ' selected subscribers'
  function submit() {
    if (!confirm('Queue this email for ' + audience + '?')) return
    void action.run(async () => {
      const result = await send<{ queued: number }>('/admin/campaigns', {
        id,
        subject,
        body,
        everyone,
        recipients: everyone ? [] : selected,
        confirmed: true,
      })
      setId(crypto.randomUUID())
      setBody('')
      setSubject('')
      setPreview(false)
      setEveryone(false)
      setSelected([])
      setHistory(1)
      campaigns.reload()
      alert(result.queued + ' emails queued')
    })
  }
  return (
    <>
      <Card>
        {preview ? (
          <>
            <h2>Email preview</h2>
            <small>To {audience}</small>
            <strong>{subject}</strong>
            <p className="whitespace-pre-wrap">{body}</p>
            <small>Unsubscribe · personal link added at send time</small>
            <div className="tools">
              <button disabled={action.busy} onClick={() => setPreview(false)}>
                Edit
              </button>
              <button className="primary" disabled={action.busy} onClick={submit}>
                Confirm & queue
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>New campaign</h2>
            <label>
              Subject
              <input value={subject} maxLength={180} onChange={(e) => setSubject(e.target.value)} />
            </label>
            <label>
              Message
              <textarea
                rows={6}
                value={body}
                maxLength={20000}
                onChange={(e) => setBody(e.target.value)}
              />
            </label>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={everyone}
                  onChange={(e) => setEveryone(e.target.checked)}
                />{' '}
                All verified, subscribed and active users
              </span>
            </label>
            {!everyone && (
              <>
                <input
                  type="search"
                  placeholder="Find subscribers"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value)
                    setPage(1)
                  }}
                />
                {users.state}
                <div className="max-h-56 overflow-auto space-y-2">
                  {users.data?.map((u) => (
                    <label key={u.id}>
                      <span>
                        <input
                          type="checkbox"
                          checked={selected.includes(u.id)}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? [...selected, u.id]
                                : selected.filter((id) => id !== u.id),
                            )
                          }
                        />{' '}
                        {u.email}
                      </span>
                    </label>
                  ))}
                </div>
                <Pager page={page} setPage={setPage} count={users.data?.length} />
              </>
            )}
            <div className="tools">
              <button
                className="primary"
                disabled={
                  !subject.trim() ||
                  !body.trim() ||
                  (!everyone && (!selected.length || selected.length > 500))
                }
                onClick={() => setPreview(true)}
              >
                Preview
              </button>
              <small>{audience}</small>
            </div>
          </>
        )}
        {action.info}
      </Card>
      <Card>
        <div className="tools justify-between">
          <h2>Delivery history</h2>
          <button
            onClick={() => {
              setOpen('')
              campaigns.reload()
            }}
          >
            Refresh
          </button>
        </div>
        <small>
          Accepted means Resend received the message. Check the provider ID in Resend for final delivery.
        </small>
        {campaigns.state}
        {campaigns.data?.map((c) => (
          <div key={c.id} className="space-y-3">
            <div className="row">
              <div>
                <strong>{c.subject}</strong>
                <small>
                  {date(c.created_at)} · {c.total} recipients
                </small>
              </div>
              <button onClick={() => setOpen(open === c.id ? '' : c.id)}>
                {open === c.id ? 'Hide' : 'Details'}
              </button>
            </div>
            <p>
              {c.queued} queued · {c.accepted} accepted · {c.skipped} skipped · {c.failed} failed
            </p>
            {open === c.id && (
              <>
                <p className="whitespace-pre-wrap">{c.body}</p>
                <History id={c.id} />
              </>
            )}
          </div>
        ))}
        <Pager page={history} setPage={setHistory} count={campaigns.data?.length} />
      </Card>
    </>
  )
}
