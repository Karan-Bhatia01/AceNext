import { BookOpen, Building2, ChevronLeft, ChevronRight, FileUp, Megaphone, Plus, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { dateTime, shortDate, useDebounced } from './format'
import { PracticeCard } from './PracticeCard'
import { send, useData } from './shared'
import type { Company, Difficulty, Draft, Notice, Question, ScheduledQuestion } from './types'
import { useFeedback, useTask } from './useFeedback'
import { Badge, Button, Card, CardTitle, Empty, ErrorLine, Field, Pager, Rows, SearchBox, Segmented, Select, Skeleton, fieldClass, type Tone } from './ui'

const DAY_MS = 86_400_000
const MAX_CSV_BYTES = 500_000
const VISIBLE_ANNOUNCEMENTS = 5

/* ---------------------------------- Companies ---------------------------------- */

export function Companies() {
  const [query, setQuery] = useState('')
  const q = useDebounced(query)
  const list = useData<Company[]>('/admin/companies?q=' + encodeURIComponent(q))
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const { confirm } = useFeedback()
  const task = useTask()

  function add() {
    void task.run('add', async () => {
      await send('/admin/companies', { name: name.trim() })
      setName('')
      list.reload()
    }, `${name.trim()} added`)
  }

  function rename() {
    if (!editing) return
    void task.run(editing.id, async () => {
      await send('/admin/companies/' + editing.id, { name: editing.name.trim() }, 'PUT')
      setEditing(null)
      list.reload()
    }, 'Company renamed')
  }

  async function remove(company: Company) {
    if (company.questions) return
    const ok = await confirm({ title: `Delete ${company.name}?`, confirm: 'Delete', danger: true })
    if (ok) void task.run(company.id, async () => {
      await send('/admin/companies/' + company.id, undefined, 'DELETE')
      list.reload()
    }, `${company.name} deleted`)
  }

  return (
    <Card>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
        <input className={`${fieldClass} flex-1 sm:max-w-xs`} placeholder="New company name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" variant="primary" icon={Plus} disabled={!name.trim()} loading={task.isBusy('add')}>
          Add company
        </Button>
        <div className="ml-auto w-full sm:w-auto">
          <SearchBox value={query} onChange={setQuery} placeholder="Search companies" />
        </div>
      </form>

      <div className="mt-4">
        {list.error && <ErrorLine text={list.error} retry={list.reload} />}
        {!list.data && list.loading && <Skeleton rows={3} />}
        {list.data?.length === 0 && <Empty icon={Building2} title={q ? 'No company matches' : 'No companies yet'} text={q ? undefined : 'Add the first one above. Practice questions are grouped by company.'} />}
        <Rows>
          {list.data?.map((company) =>
            editing?.id === company.id ? (
              <form key={company.id} className="flex flex-wrap items-center gap-2 py-3" onSubmit={(e) => { e.preventDefault(); rename() }}>
                <input autoFocus className={`${fieldClass} flex-1`} maxLength={120} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                <Button type="submit" size="sm" variant="primary" disabled={!editing.name.trim()} loading={task.isBusy(company.id)}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              </form>
            ) : (
              <div key={company.id} className="flex items-center gap-3 py-3">
                <span className="flex-1 font-medium">{company.name}</span>
                <span className="text-[13px] text-muted tabular-nums">{company.questions} question{company.questions === 1 ? '' : 's'}</span>
                <Button size="sm" variant="ghost" onClick={() => setEditing({ id: company.id, name: company.name })}>Rename</Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={company.questions > 0}
                  title={company.questions ? 'Move or delete its questions first' : undefined}
                  loading={task.isBusy(company.id)}
                  onClick={() => remove(company)}
                >
                  Delete
                </Button>
              </div>
            ),
          )}
        </Rows>
      </div>
    </Card>
  )
}

/* ----------------------------------- Editor ------------------------------------ */

const blank: Draft = { company_id: '', role: '', category: '', difficulty: 'medium', question: '', answer: '', explanation: '' }

function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function Editor({ companies, initial, close }: { companies: Company[]; initial?: Question; close: (saved: boolean) => void }) {
  const start: Draft = initial
    ? { company_id: initial.company_id, role: initial.role, category: initial.category, difficulty: initial.difficulty, question: initial.question, answer: initial.answer, explanation: initial.explanation }
    : { ...blank, company_id: companies[0]?.id ?? '' }
  const [form, setForm] = useState<Draft>(start)
  const [when, setWhen] = useState(() => toLocalInput(initial?.publish_at ?? null))
  const { confirm, toast } = useFeedback()
  const task = useTask()
  const busy = task.isBusy('save') || task.isBusy('ai')

  const dirty = JSON.stringify(form) !== JSON.stringify(start) || when !== toLocalInput(initial?.publish_at ?? null)
  const complete = Object.values(form).every((v) => v.trim())
  const topicReady = form.company_id && form.role.trim() && form.category.trim()
  const change = (key: keyof Draft, value: string) => setForm((old) => ({ ...old, [key]: value }))

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function cancel() {
    if (!dirty || (await confirm({ title: 'Discard your changes?', text: "What you've written here will be lost.", confirm: 'Discard', danger: true }))) close(false)
  }

  async function draftWithAi() {
    if (form.question.trim() && !(await confirm({ title: 'Replace the question and answer?', text: 'The AI draft will overwrite what you have written.', confirm: 'Replace' }))) return
    void task.run('ai', async () => {
      const draft = await send<Pick<Draft, 'question' | 'answer' | 'explanation'>>('/admin/generate', {
        company_id: form.company_id, role: form.role, category: form.category, difficulty: form.difficulty,
      })
      setForm((old) => ({ ...old, ...draft }))
    }, 'AI draft ready. Read it through before publishing.')
  }

  function save(publishAt: string | null, message: string) {
    void task.run('save', async () => {
      await send('/admin/questions' + (initial ? '/' + initial.id : ''), { ...form, publish_at: publishAt }, initial ? 'PUT' : 'POST')
      close(true)
    }, message)
  }

  function schedule() {
    if (new Date(when).getTime() <= Date.now()) {
      toast('Pick a time in the future to schedule it.', 'error')
      return
    }
    save(new Date(when).toISOString(), `Scheduled for ${dateTime(new Date(when).toISOString())}`)
  }

  async function publishNow() {
    if (await confirm({ title: 'Publish now?', text: 'Members will see this question on their dashboard straight away.', confirm: 'Publish' })) save(new Date().toISOString(), 'Published')
  }

  const company = companies.find((c) => c.id === form.company_id)?.name ?? ''

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <Card>
        <CardTitle title={initial ? 'Edit question' : 'New question'} action={<Button size="sm" variant="ghost" onClick={cancel}>Cancel</Button>} />
        <fieldset disabled={busy} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company">
              <Select value={form.company_id} onChange={(e) => change('company_id', e.target.value)}>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Difficulty">
              <Segmented<Difficulty>
                label="Difficulty"
                value={form.difficulty}
                onChange={(v) => change('difficulty', v)}
                options={[{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]}
              />
            </Field>
            <Field label="Role"><input className={fieldClass} maxLength={120} placeholder="e.g. Software Developer" value={form.role} onChange={(e) => change('role', e.target.value)} /></Field>
            <Field label="Topic"><input className={fieldClass} maxLength={120} placeholder="e.g. Data structures" value={form.category} onChange={(e) => change('category', e.target.value)} /></Field>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-panel px-4 py-3 ring-1 ring-line">
            <Sparkles size={16} className="text-violet-500" />
            <p className="flex-1 text-[13px] text-muted">Fill in company, role and topic, and the AI can write a first draft for you to edit.</p>
            <Button size="sm" disabled={!topicReady} loading={task.isBusy('ai')} onClick={draftWithAi}>Draft with AI</Button>
          </div>

          <Field label="Question"><textarea className={`${fieldClass} min-h-28 resize-y`} maxLength={5000} value={form.question} onChange={(e) => change('question', e.target.value)} /></Field>
          <Field label="Answer" hint="Code keeps its spacing. Members see it after pressing Show answer.">
            <textarea className={`${fieldClass} min-h-40 resize-y font-mono text-[13px]`} maxLength={5000} value={form.answer} onChange={(e) => change('answer', e.target.value)} />
          </Field>
          <Field label="Explanation"><textarea className={`${fieldClass} min-h-24 resize-y`} maxLength={5000} value={form.explanation} onChange={(e) => change('explanation', e.target.value)} /></Field>

          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <Field label="Schedule for later (optional)" hint="Your local time.">
              <input type="datetime-local" className={`${fieldClass} sm:max-w-xs`} value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" disabled={!complete} loading={task.isBusy('save')} onClick={publishNow}>Publish now</Button>
              <Button disabled={!complete || !when} onClick={schedule}>Schedule</Button>
              <Button variant="ghost" disabled={!complete} onClick={() => save(null, 'Saved as draft')}>
                {initial?.publish_at ? 'Move back to drafts' : 'Save draft'}
              </Button>
            </div>
            {!complete && <p className="text-xs text-muted">Fill in every field to save.</p>}
          </div>
        </fieldset>
      </Card>

      <div className="lg:sticky lg:top-6">
        <p className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">Preview · as members see it</p>
        <div className="rounded-2xl border border-line bg-raised p-5">
          <PracticeCard
            item={{ ...form, company, publish_at: when ? new Date(when).toISOString() : new Date().toISOString() }}
            answer={form.answer || form.explanation ? { answer: form.answer, explanation: form.explanation } : undefined}
          />
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------- Week view ---------------------------------- */

function mondayOf(ms: number) {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

function WeekView() {
  const [now] = useState(() => Date.now())
  const thisWeek = mondayOf(now).getTime()
  const [week, setWeek] = useState(thisWeek)
  const days = Array.from({ length: 7 }, (_, i) => new Date(week + i * DAY_MS))
  // Ask for a day either side so questions near midnight land on the right local day.
  const from = new Date(week - DAY_MS).toISOString().slice(0, 10)
  const list = useData<ScheduledQuestion[]>(`/admin/questions/schedule?start=${from}&days=9`)
  const byDay = (day: Date) => (list.data ?? []).filter((q) => new Date(q.publish_at).toDateString() === day.toDateString())
  const today = new Date(now).toDateString()

  return (
    <Card>
      <CardTitle
        title={`Week of ${shortDate(days[0].toISOString())}`}
        text="Days without a question are highlighted, so you can spot gaps."
        action={
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" icon={ChevronLeft} onClick={() => setWeek(week - 7 * DAY_MS)}>Previous</Button>
            <Button size="sm" variant="ghost" onClick={() => setWeek(thisWeek)}>This week</Button>
            <Button size="sm" variant="ghost" onClick={() => setWeek(week + 7 * DAY_MS)}>Next <ChevronRight size={15} /></Button>
          </div>
        }
      />
      {list.error && <ErrorLine text={list.error} retry={list.reload} />}
      <div className={`grid gap-2 sm:grid-cols-7 ${list.loading ? 'opacity-60' : ''}`}>
        {days.map((day) => {
          const items = byDay(day)
          const past = day.getTime() + DAY_MS < now
          return (
            <div key={day.toISOString()} className={`flex min-h-32 flex-col gap-2 rounded-xl p-3 ring-1 ${day.toDateString() === today ? 'ring-accent/50' : 'ring-line'} ${!items.length && !past ? 'bg-amber-500/[0.06]' : 'bg-panel'}`}>
              <p className="text-xs text-muted">
                <span className="font-semibold text-fg">{day.toLocaleDateString(undefined, { weekday: 'short' })}</span> {day.getDate()}
              </p>
              {items.map((q) => (
                <div key={q.id} className="rounded-lg bg-raised p-2 text-xs ring-1 ring-line">
                  <p className="font-medium">{q.company}</p>
                  <p className="text-muted">{q.role}</p>
                  <p className="mt-1 text-muted tabular-nums">{new Date(q.publish_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</p>
                </div>
              ))}
              {!items.length && <p className={`text-xs ${past ? 'text-muted' : 'text-amber-700 dark:text-amber-400'}`}>{past ? 'None' : 'Nothing planned'}</p>}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

/* ---------------------------------- Questions ---------------------------------- */

const QUESTION_TONE: Record<Question['status'], Tone> = { draft: 'neutral', scheduled: 'amber', published: 'green' }
const QUESTION_LABEL: Record<Question['status'], string> = { draft: 'Draft', scheduled: 'Scheduled', published: 'Live' }
type QuestionFilter = 'all' | Question['status']

function CsvImport({ done }: { done: () => void }) {
  const { confirm, toast } = useFeedback()
  const task = useTask()

  async function upload(file: File) {
    if (file.size > MAX_CSV_BYTES) {
      toast('That file is over 500 KB. Split it into smaller files.', 'error')
      return
    }
    if (!(await confirm({ title: `Import drafts from ${file.name}?`, text: 'Every row is saved as a draft. If any row has a problem, nothing is imported.', confirm: 'Import' }))) return
    void task.run('import', async () => {
      await send('/admin/import', { csv_text: await file.text() })
      done()
    }, 'Drafts imported')
  }

  return (
    <details className="group rounded-2xl border border-line bg-raised">
      <summary className="flex cursor-pointer items-center gap-2 p-5 font-medium">
        <FileUp size={16} className="text-muted" /> Import drafts from a spreadsheet (CSV)
        <ChevronRight size={16} className="ml-auto text-muted transition-transform group-open:rotate-90" />
      </summary>
      <div className="flex flex-col gap-3 px-5 pb-5 text-[13px] text-muted">
        <p>Save your sheet as CSV with exactly these column names in the first row. Up to 200 rows; companies must already exist.</p>
        <code className="block overflow-x-auto rounded-lg bg-panel px-3 py-2 font-mono text-xs text-fg ring-1 ring-line">company,role,category,difficulty,question,answer,explanation</code>
        <p>Difficulty is easy, medium or hard.</p>
        <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 font-medium text-fg transition hover:bg-panel">
          <FileUp size={15} /> {task.isBusy('import') ? 'Importing…' : 'Choose CSV file'}
          <input
            type="file"
            accept=".csv"
            className="sr-only"
            disabled={task.isBusy('import')}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void upload(file)
            }}
          />
        </label>
      </div>
    </details>
  )
}

export function Questions() {
  const [query, setQuery] = useState('')
  const q = useDebounced(query)
  const [status, setStatus] = useState<QuestionFilter>('all')
  const [company, setCompany] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<'list' | 'week'>('list')
  const [edit, setEdit] = useState<Question | 'new' | null>(null)
  const companies = useData<Company[]>('/admin/companies')
  const list = useData<Question[]>('/admin/questions?' + new URLSearchParams({ q, status, page: String(page), ...(company ? { company } : {}) }))
  const { confirm } = useFeedback()
  const task = useTask()

  if (companies.error) return <ErrorLine text={companies.error} retry={companies.reload} />
  if (!companies.data) return <Skeleton />
  if (!companies.data.length) {
    return (
      <Card>
        <Empty icon={Building2} title="Add a company first" text="Every question belongs to a company." action={<Link to="/admin/companies" className="font-medium text-accent">Go to Companies</Link>} />
      </Card>
    )
  }
  if (edit) {
    return (
      <Editor
        initial={edit === 'new' ? undefined : edit}
        companies={companies.data}
        close={(saved) => {
          setEdit(null)
          if (saved) list.reload()
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  async function remove(item: Question) {
    const ok = await confirm({ title: 'Delete this question?', text: 'It disappears from dashboards, along with its view counts.', confirm: 'Delete', danger: true })
    if (ok) void task.run(item.id, async () => {
      await send('/admin/questions/' + item.id, undefined, 'DELETE')
      list.reload()
    }, 'Question deleted')
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" icon={Plus} onClick={() => setEdit('new')}>New question</Button>
        <Segmented<'list' | 'week'> label="View" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'week', label: 'Week' }]} />
      </div>

      {view === 'week' ? (
        <WeekView />
      ) : (
        <>
          <Card>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <SearchBox value={query} onChange={(v) => { setQuery(v); setPage(1) }} placeholder="Search question, role or topic" />
              <Segmented<QuestionFilter>
                label="Status"
                value={status}
                onChange={(v) => { setStatus(v); setPage(1) }}
                options={[{ value: 'all', label: 'All' }, { value: 'draft', label: 'Drafts' }, { value: 'scheduled', label: 'Scheduled' }, { value: 'published', label: 'Live' }]}
              />
              <Select aria-label="Company" className="w-44" value={company} onChange={(e) => { setCompany(e.target.value); setPage(1) }}>
                <option value="">All companies</option>
                {companies.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            {list.error && <ErrorLine text={list.error} retry={list.reload} />}
            {!list.data && list.loading && <Skeleton />}
            {list.data?.length === 0 && <Empty icon={BookOpen} title="No questions here" text="Try another filter, or write a new question." />}
            <Rows>
              {list.data?.map((item) => (
                <div key={item.id} className="flex flex-wrap items-start gap-4 py-4">
                  <div className="min-w-0 flex-1 basis-80">
                    <p className="flex flex-wrap items-center gap-2 text-[13px]">
                      <Badge tone={QUESTION_TONE[item.status]}>{QUESTION_LABEL[item.status]}</Badge>
                      <span className="font-medium">{item.company}</span>
                      <span className="text-muted">· {item.role} · {item.category} · {item.difficulty}</span>
                    </p>
                    <p className="mt-2 line-clamp-2 whitespace-pre-wrap">{item.question}</p>
                    <p className="mt-1 text-xs text-muted">
                      {item.status === 'draft' ? `Created ${shortDate(item.created_at)}` : `${item.status === 'scheduled' ? 'Goes live' : 'Went live'} ${dateTime(item.publish_at!)}`}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setEdit(item)}>Edit</Button>
                    <Button size="sm" variant="danger" loading={task.isBusy(item.id)} onClick={() => remove(item)}>Delete</Button>
                  </div>
                </div>
              ))}
            </Rows>
            <Pager page={page} setPage={setPage} count={list.data?.length} />
          </Card>
          <CsvImport done={list.reload} />
        </>
      )}
    </>
  )
}

/* -------------------------------- Announcements -------------------------------- */

export function Announcements() {
  const list = useData<Notice[]>('/admin/announcements')
  const [message, setMessage] = useState('')
  const { confirm } = useFeedback()
  const task = useTask()

  function post() {
    void task.run('post', async () => {
      await send('/admin/announcements', { message })
      setMessage('')
      list.reload()
    }, 'Announcement posted')
  }

  async function remove(notice: Notice) {
    if (await confirm({ title: 'Remove this announcement?', text: 'It disappears from every dashboard.', confirm: 'Remove', danger: true }))
      void task.run(notice.id, async () => {
        await send('/admin/announcements/' + notice.id, undefined, 'DELETE')
        list.reload()
      }, 'Announcement removed')
  }

  return (
    <>
      <Card>
        <CardTitle title="New announcement" text={`The ${VISIBLE_ANNOUNCEMENTS} newest show at the top of every member's dashboard.`} />
        <textarea className={`${fieldClass} min-h-24 resize-y`} maxLength={5000} placeholder="e.g. New Google questions every Monday!" value={message} onChange={(e) => setMessage(e.target.value)} />
        {message.trim() && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">Preview</p>
            <p className="flex items-center gap-2.5 rounded-xl bg-panel px-4 py-3 whitespace-pre-wrap ring-1 ring-line">
              <span className="size-1.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgb(16_185_129/0.18)]" />
              {message}
            </p>
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <Button variant="primary" icon={Megaphone} disabled={!message.trim()} loading={task.isBusy('post')} onClick={post}>Post announcement</Button>
        </div>
      </Card>

      <Card>
        <CardTitle title="Posted" />
        {list.error && <ErrorLine text={list.error} retry={list.reload} />}
        {!list.data && list.loading && <Skeleton rows={2} />}
        {list.data?.length === 0 && <Empty icon={Megaphone} title="No announcements" text="Dashboards show nothing at the top until you post one." />}
        <Rows>
          {list.data?.map((notice, i) => (
            <div key={notice.id} className="flex flex-wrap items-start gap-4 py-4">
              <div className="min-w-0 flex-1 basis-72">
                <p className="whitespace-pre-wrap">{notice.message}</p>
                <p className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                  {i < VISIBLE_ANNOUNCEMENTS ? <Badge tone="green">Showing</Badge> : <Badge>Hidden · older than the newest {VISIBLE_ANNOUNCEMENTS}</Badge>}
                  Posted {dateTime(notice.created_at)}
                </p>
              </div>
              <Button size="sm" variant="danger" loading={task.isBusy(notice.id)} onClick={() => remove(notice)}>Remove</Button>
            </div>
          ))}
        </Rows>
      </Card>
    </>
  )
}

