import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Filter, Pager } from './Controls'
import { date, send, useAction, useData, type Notice } from './shared'

type Company = { id: string; name: string; questions: number }
type Draft = {
  company_id: string
  role: string
  category: string
  difficulty: string
  question: string
  answer: string
  explanation: string
}
type Question = Draft & { id: string; company: string; publish_at: string | null; status: string }
const blank: Draft = {
  company_id: '',
  role: '',
  category: '',
  difficulty: 'medium',
  question: '',
  answer: '',
  explanation: '',
}

export function Companies() {
  const [query, setQuery] = useState('')
  const list = useData<Company[]>('/admin/companies?q=' + encodeURIComponent(query))
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const action = useAction()
  function clear() {
    setId('')
    setName('')
  }
  return (
    <>
      <Card>
        <h2>{id ? 'Edit company' : 'New company'}</h2>
        <form
          className="tools"
          onSubmit={(e) => {
            e.preventDefault()
            void action.run(async () => {
              await send(
                '/admin/companies' + (id ? '/' + id : ''),
                { name: name.trim() },
                id ? 'PUT' : 'POST',
              )
              clear()
              setQuery('')
              list.reload()
            }, 'Company saved')
          }}
        >
          <input
            placeholder="Company name"
            maxLength={120}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="primary" disabled={action.busy || !name.trim()}>
            {id ? 'Save changes' : 'Add company'}
          </button>
          {id && (
            <button type="button" onClick={clear}>
              Cancel
            </button>
          )}
        </form>
        {action.info}
      </Card>
      <Card>
        <input
          type="search"
          placeholder="Search companies"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {list.state}
        {list.data?.map((c) => (
          <div key={c.id} className="row">
            <div>
              {c.name}
              <small>{c.questions} questions</small>
            </div>
            <div className="tools">
              <button
                onClick={() => {
                  setId(c.id)
                  setName(c.name)
                  window.scrollTo(0, 0)
                }}
              >
                Edit
              </button>
              <button
                className="text-danger"
                onClick={() => {
                  if (confirm('Delete ' + c.name + '?'))
                    void action.run(async () => {
                      await send('/admin/companies/' + c.id, undefined, 'DELETE')
                      clear()
                      list.reload()
                    })
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </Card>
    </>
  )
}

function Editor({
  companies,
  initial,
  close,
}: {
  companies: Company[]
  initial?: Question
  close: (saved: boolean) => void
}) {
  const [form, setForm] = useState<Draft>(() =>
    initial
      ? {
          company_id: initial.company_id,
          role: initial.role,
          category: initial.category,
          difficulty: initial.difficulty,
          question: initial.question,
          answer: initial.answer,
          explanation: initial.explanation,
        }
      : { ...blank, company_id: companies[0]?.id ?? '' },
  )
  const [when, setWhen] = useState(() => {
    if (!initial?.publish_at) return ''
    const d = new Date(initial.publish_at)
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  })
  const action = useAction()
  const change = (k: keyof Draft, v: string) => setForm((old) => ({ ...old, [k]: v }))
  const complete = Object.values(form).every((v) => v.trim())
  const topic = {
    company_id: form.company_id,
    role: form.role,
    category: form.category,
    difficulty: form.difficulty,
  }
  function save(at: string | null) {
    void action.run(async () => {
      await send(
        '/admin/questions' + (initial ? '/' + initial.id : ''),
        { ...form, publish_at: at },
        initial ? 'PUT' : 'POST',
      )
      close(true)
    })
  }
  return (
    <Card>
      <div className="tools justify-between">
        <h2>{initial ? 'Edit question' : 'New question'}</h2>
        <button onClick={() => close(false)}>Cancel</button>
      </div>
      <fieldset disabled={action.busy} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <label>
            Company
            <select value={form.company_id} onChange={(e) => change('company_id', e.target.value)}>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Difficulty
            <Filter
              label="difficulty"
              values={['easy', 'medium', 'hard']}
              value={form.difficulty}
              onChange={(v) => change('difficulty', v)}
            />
          </label>
          <label>
            Role
            <input maxLength={120} value={form.role} onChange={(e) => change('role', e.target.value)} />
          </label>
          <label>
            Category
            <input
              maxLength={120}
              value={form.category}
              onChange={(e) => change('category', e.target.value)}
            />
          </label>
        </div>
        <button
          disabled={!Object.values(topic).every((v) => v.trim())}
          onClick={() => {
            if (
              !form.question ||
              confirm('Replace the question and answer fields with an AI suggestion?')
            )
              void action.run(async () => {
                const generated = await send<Pick<Draft, 'question' | 'answer' | 'explanation'>>(
                  '/admin/generate',
                  topic,
                )
                setForm({ ...form, ...generated })
              }, 'Review the generated text before saving or publishing.')
          }}
        >
          Suggest with Groq
        </button>
        {(['question', 'answer', 'explanation'] as const).map((k) => (
          <label key={k}>
            <span className="capitalize">{k}</span>
            <textarea maxLength={5000} value={form[k]} onChange={(e) => change(k, e.target.value)} />
          </label>
        ))}
        <label>
          Publication time (local)
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        <div className="tools">
          <button disabled={!complete} onClick={() => save(null)}>
            {initial?.publish_at ? 'Return to draft' : 'Save draft'}
          </button>
          <button
            disabled={!complete || !when}
            onClick={() => {
              if (new Date(when).getTime() <= Date.now()) {
                alert('Choose a future time')
                return
              }
              save(new Date(when).toISOString())
            }}
          >
            Schedule
          </button>
          <button
            className="primary"
            disabled={!complete}
            onClick={() => {
              if (confirm('Publish this question now?')) save(new Date().toISOString())
            }}
          >
            Publish now
          </button>
        </div>
      </fieldset>
      {action.info}
    </Card>
  )
}

export function Questions() {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [company, setCompany] = useState('')
  const [page, setPage] = useState(1)
  const [edit, setEdit] = useState<Question | 'new' | null>(null)
  const companies = useData<Company[]>('/admin/companies')
  const list = useData<Question[]>(
    '/admin/questions?' +
      new URLSearchParams({ q, status, page: String(page), ...(company ? { company } : {}) }),
  )
  const action = useAction()
  function refresh() {
    setQ('')
    setStatus('all')
    setCompany('')
    setPage(1)
    list.reload()
  }
  if (!companies.data?.length)
    return (
      <Card>
        {companies.state}
        <Link to="/admin/companies" className="text-accent">
          Add a company first
        </Link>
      </Card>
    )
  if (edit)
    return (
      <Editor
        initial={edit === 'new' ? undefined : edit}
        companies={companies.data}
        close={(saved) => {
          setEdit(null)
          if (saved) refresh()
        }}
      />
    )
  return (
    <>
      <div className="tools">
        <button className="primary" onClick={() => setEdit('new')}>
          New question
        </button>
        <input
          type="search"
          placeholder="Search role, topic or text"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />
        <Filter
          label="states"
          values={['all', 'draft', 'published', 'scheduled']}
          value={status}
          onChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
        />
        <select
          aria-label="Company"
          value={company}
          onChange={(e) => {
            setCompany(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All companies</option>
          {companies.data.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <Card>
        <details>
          <summary>Import drafts from CSV</summary>
          <p className="my-3">Use existing company names. Up to 200 rows and 500 KB with this header</p>
          <code className="block mb-3">
            company,role,category,difficulty,question,answer,explanation
          </code>
          <small>Use easy, medium or hard for difficulty.</small>
          <input
            type="file"
            accept=".csv"
            disabled={action.busy}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file && confirm('Import drafts from ' + file.name + '?'))
                void action.run(
                  async () => {
                    if (file.size > 500000) {
                      alert('File exceeds 500 KB')
                      return
                    }
                    await send('/admin/import', { csv_text: await file.text() })
                    refresh()
                  },
                  file.size <= 500000 ? 'Drafts imported' : '',
                )
            }}
          />
        </details>
        {action.info}
      </Card>
      {list.state}
      {list.data?.map((item) => (
        <Card key={item.id}>
          <div className="tools justify-between">
            <strong>
              {item.company} · {item.role}
            </strong>
            <span className="text-accent capitalize">{item.status}</span>
          </div>
          <p className="whitespace-pre-wrap">{item.question}</p>
          <small>
            {item.category} · {item.difficulty} {item.publish_at && ' · ' + date(item.publish_at)}
          </small>
          <div className="tools">
            <button
              onClick={() => {
                setEdit(item)
                window.scrollTo(0, 0)
              }}
            >
              Review & edit
            </button>
            <button
              className="text-danger"
              onClick={() => {
                if (confirm('Delete question and its engagement history?'))
                  void action.run(async () => {
                    await send('/admin/questions/' + item.id, undefined, 'DELETE')
                    list.reload()
                  })
              }}
            >
              Delete
            </button>
          </div>
        </Card>
      ))}
      <Pager page={page} setPage={setPage} count={list.data?.length} />
    </>
  )
}

export function Announcements() {
  const list = useData<Notice[]>('/admin/announcements')
  const [message, setMessage] = useState('')
  const action = useAction()
  return (
    <>
      <Card>
        <h2>Dashboard announcement</h2>
        <small>The five most recent posts appear on member dashboards.</small>
        <textarea
          maxLength={5000}
          placeholder="Write a message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button
          className="primary"
          disabled={action.busy || !message.trim()}
          onClick={() =>
            action.run(async () => {
              await send('/admin/announcements', { message })
              setMessage('')
              list.reload()
            })
          }
        >
          Post announcement
        </button>
        {action.info}
      </Card>
      {list.state}
      {list.data?.map((n) => (
        <Card key={n.id}>
          <p className="whitespace-pre-wrap">{n.message}</p>
          <div className="tools justify-between">
            <small>{date(n.created_at)}</small>
            <button
              onClick={() => {
                if (confirm('Remove announcement?'))
                  void action.run(async () => {
                    await send('/admin/announcements/' + n.id, undefined, 'DELETE')
                    list.reload()
                  })
              }}
            >
              Remove
            </button>
          </div>
        </Card>
      ))}
    </>
  )
}
