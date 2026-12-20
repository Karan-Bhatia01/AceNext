import { AlertTriangle, ChevronDown, Inbox, Mail, Save, Send, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ago, dateTime, sentence, useDebounced } from './format'
import { send, useData } from './shared'
import type { Campaign, Delivery, MailStatus, User } from './types'
import { useFeedback, useTask } from './useFeedback'
import { Badge, Button, Card, CardTitle, Empty, ErrorLine, Field, Pager, Rows, SearchBox, Segmented, Skeleton, fieldClass, type Tone } from './ui'

const DRAFTS_KEY = 'acenext-admin-email-drafts'
const REFRESH_WHILE_SENDING_MS = 5000
const MAX_RECIPIENTS = 500

type SavedDraft = { id: string; subject: string; body: string; saved_at: string }

// Drafts live in this browser only. Storage can be blocked, so every access is guarded.
function readDrafts(): SavedDraft[] {
  try {
    return JSON.parse(localStorage.getItem(DRAFTS_KEY) ?? '[]')
  } catch {
    return []
  }
}
function writeDrafts(drafts: SavedDraft[]) {
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts))
  } catch {
    // Storage blocked: drafts just won't persist.
  }
}

function SenderStatus({ status }: { status: MailStatus }) {
  if (!status.configured) {
    return (
      <div className="flex gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-5">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
        <div>
          <p className="font-medium">Email isn't set up yet</p>
          <p className="mt-1 text-[13px] text-muted">
            You can write and save drafts, but nothing can be sent until a developer adds the Resend key, the sender address and
            the public API address to the backend settings.
          </p>
        </div>
      </div>
    )
  }
  if (!status.sender_running) {
    return (
      <div className="flex gap-3 rounded-2xl border border-red-500/30 bg-red-500/[0.06] p-5">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-600" />
        <div>
          <p className="font-medium">{status.queued} email{status.queued === 1 ? ' is' : 's are'} waiting to go out</p>
          <p className="mt-1 text-[13px] text-muted">
            The email sender isn't running, so queued emails stay put. Ask a developer to start it with{' '}
            <code className="rounded bg-panel px-1 py-0.5 font-mono text-xs text-fg">python -m app.admin.mail</code>.
          </p>
        </div>
      </div>
    )
  }
  return (
    <p className="flex items-center gap-2 text-[13px] text-muted">
      <span className="size-2 rounded-full bg-emerald-500" />
      Email is ready.{status.queued ? ` Sending ${status.queued} now.` : ''} {status.last_sent_at && `Last email went out ${ago(status.last_sent_at).toLowerCase()}.`}
    </p>
  )
}

const DELIVERY: Record<string, { label: string; tone: Tone }> = {
  accepted: { label: 'Sent', tone: 'green' },
  queued: { label: 'Waiting', tone: 'amber' },
  skipped: { label: 'Not sent · unsubscribed', tone: 'neutral' },
  failed: { label: 'Failed', tone: 'red' },
}

function Deliveries({ id }: { id: string }) {
  const [page, setPage] = useState(1)
  const list = useData<Delivery[]>(`/admin/campaigns/${id}?page=${page}`)
  const task = useTask()
  if (list.error) return <ErrorLine text={list.error} retry={list.reload} />
  if (!list.data) return <Skeleton rows={2} />
  return (
    <div className="rounded-xl bg-panel p-1 ring-1 ring-line">
      {list.data.map((d) => {
        const shown = DELIVERY[d.status] ?? { label: d.status, tone: 'neutral' as Tone }
        return (
          <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-lg px-3 py-2.5">
            <span className="min-w-0 flex-1 truncate">{d.email ?? 'Deleted account'}</span>
            <Badge tone={shown.tone}>{d.provider_event ? sentence(d.provider_event.replace(/_/g, ' ')) : shown.label}</Badge>
            {d.status === 'accepted' && (
              <Button
                size="sm"
                variant="ghost"
                loading={task.isBusy(d.id)}
                onClick={() => task.run(d.id, async () => { await send(`/admin/deliveries/${d.id}/refresh`); list.reload() })}
              >
                Check inbox status
              </Button>
            )}
          </div>
        )
      })}
      <Pager page={page} setPage={setPage} count={list.data.length} />
    </div>
  )
}

function History() {
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState('')
  const list = useData<Campaign[]>(`/admin/campaigns?page=${page}`)
  const sending = list.data?.some((c) => c.queued > 0)
  const { reload } = list

  // While anything is still sending, refresh so the progress bars move on their own.
  useEffect(() => {
    if (!sending) return
    const timer = setInterval(reload, REFRESH_WHILE_SENDING_MS)
    return () => clearInterval(timer)
  }, [sending, reload])

  return (
    <Card>
      <CardTitle title="Sent campaigns" text='"Sent" means the email service accepted it. Use "Check inbox status" to see if it was delivered.' />
      {list.error && <ErrorLine text={list.error} retry={list.reload} />}
      {!list.data && list.loading && <Skeleton rows={2} />}
      {list.data?.length === 0 && <Empty icon={Inbox} title="No campaigns yet" />}
      <Rows>
        {list.data?.map((c) => {
          const done = c.accepted + c.skipped + c.failed
          return (
            <div key={c.id} className="py-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="font-medium">{c.subject}</p>
                  <p className="text-[13px] text-muted">{dateTime(c.created_at)} · {c.total} recipient{c.total === 1 ? '' : 's'}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setOpen(open === c.id ? '' : c.id)} aria-expanded={open === c.id}>
                  Details <ChevronDown size={14} className={`transition-transform ${open === c.id ? 'rotate-180' : ''}`} />
                </Button>
              </div>
              <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-panel ring-1 ring-line">
                <div className="bg-emerald-500 transition-[width] duration-700" style={{ width: `${(100 * c.accepted) / (c.total || 1)}%` }} />
                <div className="bg-line transition-[width] duration-700" style={{ width: `${(100 * c.skipped) / (c.total || 1)}%` }} />
                <div className="bg-red-500 transition-[width] duration-700" style={{ width: `${(100 * c.failed) / (c.total || 1)}%` }} />
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted tabular-nums">
                <span>{c.accepted} sent</span>
                {c.queued > 0 && <span className="text-amber-700 dark:text-amber-400">{c.queued} waiting</span>}
                {c.skipped > 0 && <span>{c.skipped} unsubscribed since</span>}
                {c.failed > 0 && <span className="text-danger">{c.failed} failed</span>}
                {done === c.total && c.total > 0 && <span>Finished</span>}
              </p>
              {open === c.id && (
                <div className="mt-4 flex flex-col gap-3">
                  <p className="rounded-xl border border-line p-4 whitespace-pre-wrap">{c.body}</p>
                  <Deliveries id={c.id} />
                </div>
              )}
            </div>
          )
        })}
      </Rows>
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </Card>
  )
}

function Recipients({ selected, setSelected }: { selected: string[]; setSelected: (ids: string[]) => void }) {
  const [query, setQuery] = useState('')
  const q = useDebounced(query)
  const [page, setPage] = useState(1)
  const users = useData<User[]>(`/admin/users?status=eligible&page=${page}&q=${encodeURIComponent(q)}`)
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-panel p-4 ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setPage(1) }} placeholder="Find subscribed members" />
        <span className="text-[13px] text-muted">{selected.length} chosen{selected.length > MAX_RECIPIENTS && ` · ${MAX_RECIPIENTS} at most`}</span>
      </div>
      {!users.data && users.loading && <Skeleton rows={2} />}
      {users.data?.length === 0 && <p className="text-muted">No subscribed members match.</p>}
      <div className="flex max-h-60 flex-col overflow-auto" data-lenis-prevent>
        {users.data?.map((u) => (
          <label key={u.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-raised">
            <input
              type="checkbox"
              className="size-4 accent-[var(--accent)]"
              checked={selected.includes(u.id)}
              onChange={(e) => setSelected(e.target.checked ? [...selected, u.id] : selected.filter((id) => id !== u.id))}
            />
            <span className="min-w-0 flex-1 truncate">{u.full_name || u.email}</span>
            {u.full_name && <span className="truncate text-[13px] text-muted">{u.email}</span>}
          </label>
        ))}
      </div>
      <Pager page={page} setPage={setPage} count={users.data?.length} />
    </div>
  )
}

export default function Campaigns() {
  const status = useData<MailStatus>('/admin/campaigns/status')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [everyone, setEveryone] = useState(true)
  const [selected, setSelected] = useState<string[]>([])
  const [preview, setPreview] = useState(false)
  const [id, setId] = useState(() => crypto.randomUUID())
  const [drafts, setDrafts] = useState(readDrafts)
  const [sent, setSent] = useState(0)
  const { confirm, toast } = useFeedback()
  const task = useTask()

  const ready = subject.trim() && body.trim() && (everyone || (selected.length > 0 && selected.length <= MAX_RECIPIENTS))
  const canSend = status.data?.configured
  const audience = everyone ? 'everyone subscribed' : `${selected.length} chosen member${selected.length === 1 ? '' : 's'}`

  function saveDraft() {
    const next = [{ id: crypto.randomUUID(), subject, body, saved_at: new Date().toISOString() }, ...drafts.filter((d) => d.subject !== subject || d.body !== body)]
    setDrafts(next)
    writeDrafts(next)
    toast('Draft saved in this browser')
  }

  function deleteDraft(draftId: string) {
    const next = drafts.filter((d) => d.id !== draftId)
    setDrafts(next)
    writeDrafts(next)
  }

  async function load(draft: SavedDraft) {
    if ((subject || body) && !(await confirm({ title: 'Replace what you have written?', confirm: 'Load draft' }))) return
    setSubject(draft.subject)
    setBody(draft.body)
  }

  function sendTest() {
    void task.run('test', () => send('/admin/campaigns/test', { subject, body }), 'Test sent to your email')
  }

  async function queue() {
    if (!(await confirm({ title: `Send to ${audience}?`, text: "Emails start going out straight away and can't be recalled.", confirm: 'Send' }))) return
    void task.run('send', async () => {
      const result = await send<{ queued: number }>('/admin/campaigns', { id, subject, body, everyone, recipients: everyone ? [] : selected, confirmed: true })
      toast(`${result.queued} email${result.queued === 1 ? '' : 's'} on the way`)
      setId(crypto.randomUUID())
      setSubject('')
      setBody('')
      setSelected([])
      setEveryone(true)
      setPreview(false)
      setSent((n) => n + 1)
      status.reload()
    })
  }

  return (
    <>
      {status.data && <SenderStatus status={status.data} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <Card>
          {preview ? (
            <>
              <CardTitle title="Check before sending" text={`To ${audience}`} action={<Button size="sm" variant="ghost" onClick={() => setPreview(false)}>Edit</Button>} />
              <div className="rounded-xl border border-line">
                <div className="border-b border-line px-5 py-3">
                  <p className="text-xs text-muted">Subject</p>
                  <p className="font-medium">{subject}</p>
                </div>
                <p className="px-5 py-4 whitespace-pre-wrap">{body}</p>
                <p className="border-t border-line px-5 py-3 text-xs text-muted">Each person gets their own unsubscribe link at the bottom.</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button variant="primary" icon={Send} disabled={!canSend} loading={task.isBusy('send')} onClick={queue}>Send now</Button>
                <Button icon={Mail} disabled={!canSend} loading={task.isBusy('test')} onClick={sendTest}>Send test to me</Button>
              </div>
            </>
          ) : (
            <>
              <CardTitle title="New email" />
              <div className="flex flex-col gap-4">
                <Field label="Subject">
                  <input className={fieldClass} maxLength={180} value={subject} onChange={(e) => setSubject(e.target.value.replace(/[\r\n]/g, ''))} />
                </Field>
                <Field label="Message" hint="Plain text. An unsubscribe link is added at the bottom automatically.">
                  <textarea className={`${fieldClass} min-h-44 resize-y`} maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} />
                </Field>
                <Field label="Send to">
                  <Segmented<'all' | 'some'>
                    label="Send to"
                    value={everyone ? 'all' : 'some'}
                    onChange={(v) => setEveryone(v === 'all')}
                    options={[{ value: 'all', label: 'Everyone subscribed' }, { value: 'some', label: 'Choose people' }]}
                  />
                </Field>
                {!everyone && <Recipients selected={selected} setSelected={setSelected} />}
                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button variant="primary" disabled={!ready} onClick={() => setPreview(true)}>Preview</Button>
                  <Button icon={Mail} disabled={!subject.trim() || !body.trim() || !canSend} loading={task.isBusy('test')} onClick={sendTest}>Send test to me</Button>
                  <Button variant="ghost" icon={Save} disabled={!subject.trim() && !body.trim()} onClick={saveDraft}>Save draft</Button>
                </div>
              </div>
            </>
          )}
        </Card>

        <Card>
          <CardTitle title="Saved drafts" text="Kept in this browser." />
          {!drafts.length && <p className="text-[13px] text-muted">None yet.</p>}
          <div className="flex flex-col gap-1">
            {drafts.map((draft) => (
              <div key={draft.id} className="group flex items-center gap-1 rounded-lg hover:bg-panel">
                <button type="button" className="min-w-0 flex-1 px-2 py-2 text-left" onClick={() => load(draft)}>
                  <p className="truncate font-medium">{draft.subject || 'No subject'}</p>
                  <p className="text-xs text-muted">{ago(draft.saved_at)}</p>
                </button>
                <button type="button" aria-label="Delete draft" className="mr-1 rounded-md p-1.5 text-muted opacity-0 transition group-hover:opacity-100 hover:text-danger focus:opacity-100" onClick={() => deleteDraft(draft.id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <History key={sent} />
    </>
  )
}
