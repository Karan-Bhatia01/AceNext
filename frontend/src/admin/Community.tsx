import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, ShieldCheck } from 'lucide-react'
import { Pager } from './Controls'
import { send, useAction, useData, type Notice } from './shared'

type Question = {
  id: string
  company: string
  role: string
  difficulty: string
  category: string
  question: string
  publish_at: string
}
type Feed = {
  disabled?: boolean
  is_admin: boolean
  subscribed: boolean
  announcements: Notice[]
  questions: Question[]
}

function Practice({ item }: { item: Question }) {
  const [answer, setAnswer] = useState<{ answer: string; explanation: string }>()
  const action = useAction()
  return (
    <div className="space-y-2 border-t border-line py-3">
      <div className="text-xs text-muted">
        {item.company} · {item.role} · {item.category} · {item.difficulty} ·{' '}
        {new Date(item.publish_at).toLocaleDateString()}
      </div>
      <p className="font-medium whitespace-pre-wrap">{item.question}</p>
      {answer ? (
        <div className="whitespace-pre-wrap space-y-2">
          <p>{answer.answer}</p>
          <p className="text-muted">{answer.explanation}</p>
        </div>
      ) : (
        <button
          className="text-accent"
          disabled={action.busy}
          onClick={() =>
            action.run(async () => setAnswer(await send('/community/questions/' + item.id)))
          }
        >
          Show answer
        </button>
      )}
      {action.info}
    </div>
  )
}

export default function Community() {
  const [page, setPage] = useState(1)
  const feed = useData<Feed>('/community?page=' + page)
  const [message, setMessage] = useState('')
  const action = useAction()
  const d = feed.data
  if (d?.disabled) return null
  return (
    <div className="mb-5 shrink-0 text-sm space-y-3 [overflow-wrap:anywhere]">
      {feed.state}
      {d?.announcements.map((n) => (
        <div key={n.id} className="bg-soft rounded-xl p-3 whitespace-pre-wrap">
          <strong>Announcement · </strong>
          {n.message}
        </div>
      ))}
      <div className="flex gap-4 items-center">
        {d?.is_admin && (
          <Link className="inline-flex gap-1 items-center text-accent" to="/admin">
            <ShieldCheck size={16} /> Admin
          </Link>
        )}
        {d && (
          <details open={page > 1} className="flex-1 rounded-xl bg-panel border border-line p-3 group">
            <summary className="cursor-pointer flex items-center justify-between font-medium">
              Daily practice {d.questions[0] ? '· ' + d.questions[0].company : ''}
              <ChevronRight className="group-open:rotate-90" size={17} />
            </summary>
            <div className="mt-3 max-h-72 overflow-auto">
              {!d.questions.length && <p>No more questions yet.</p>}
              {d.questions.map((q) => (
                <Practice key={q.id} item={q} />
              ))}
              <Pager page={page} setPage={setPage} count={d.questions.length} size={5} />
            </div>
          </details>
        )}
      </div>
      <details>
        <summary className="text-muted cursor-pointer">Feedback & email preferences</summary>
        <div className="pt-3 space-y-2">
          {d && (
            <label>
              <input
                type="checkbox"
                checked={d.subscribed}
                disabled={action.busy}
                onChange={(e) => {
                  const subscribed = e.target.checked
                  void action.run(async () => {
                    await send('/subscription', { subscribed }, 'PUT')
                    feed.reload()
                  }, 'Preference updated')
                }}
              />{' '}
              Send me AceNext updates by email
            </label>
          )}
          <textarea
            className="block w-full border border-line rounded-lg p-2"
            placeholder="Share feedback without personal or sensitive details"
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <button
            className="text-accent"
            disabled={!message.trim() || action.busy}
            onClick={() =>
              action.run(async () => {
                await send('/feedback', { message })
                setMessage('')
              }, 'Feedback sent')
            }
          >
            Send feedback
          </button>
          {action.info}
        </div>
      </details>
    </div>
  )
}
