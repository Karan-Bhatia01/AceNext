import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare, ShieldCheck, Sparkles } from 'lucide-react'
import { PracticeCard } from './PracticeCard'
import { send, useAction, useData } from './shared'
import type { Notice } from './types'
import { Pager } from './ui'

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
    <>
      <PracticeCard
        item={item}
        answer={answer}
        revealing={action.busy}
        onReveal={() => action.run(async () => setAnswer(await send('/community/questions/' + item.id)))}
      />
      {action.info}
    </>
  )
}

type Panel = 'practice' | 'feedback' | null

const pillBase = 'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] transition'
const pill = `${pillBase} text-muted hover:bg-panel hover:text-fg`

/** Opens and closes smoothly while staying in the page, so its content keeps its state. */
function Drawer({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={`grid transition-[grid-template-rows,opacity] duration-300 ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
      <div className="overflow-hidden" inert={!open}>
        <div className="mt-3 rounded-2xl border border-line bg-raised p-5">{children}</div>
      </div>
    </div>
  )
}

export default function Community() {
  const [page, setPage] = useState(1)
  const feed = useData<Feed>('/community?page=' + page)
  const [message, setMessage] = useState('')
  const [panel, setPanel] = useState<Panel>(null)
  const action = useAction()
  const d = feed.data
  if (d?.disabled) return null

  const toggle = (next: Panel) => setPanel(panel === next ? null : next)
  const tab = (name: Panel) => `${pill} ${panel === name ? 'bg-panel text-fg' : ''}`

  return (
    <div className="mb-6 shrink-0 text-sm [overflow-wrap:anywhere]">
      {feed.state}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {d?.announcements.map((n) => (
            <p key={n.id} className="flex items-center gap-2.5 whitespace-pre-wrap">
              <span className="size-1.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgb(16_185_129/0.18)]" />
              {n.message}
            </p>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {d?.is_admin && (
            <Link
              className={`${pillBase} bg-violet-500/10 font-medium text-violet-700 hover:bg-violet-500/15 dark:text-violet-300`}
              to="/admin"
            >
              <ShieldCheck size={14} /> Admin
            </Link>
          )}
          {d && (
            <button
              type="button"
              className={`${pillBase} bg-soft font-medium text-accent hover:brightness-110 ${panel === 'practice' ? 'ring-1 ring-accent/40' : ''}`}
              aria-expanded={panel === 'practice'}
              onClick={() => toggle('practice')}
            >
              <Sparkles size={14} />
              Daily practice{d.questions[0] ? ' · ' + d.questions[0].company : ''}
            </button>
          )}
          <button type="button" className={tab('feedback')} aria-expanded={panel === 'feedback'} onClick={() => toggle('feedback')}>
            <MessageSquare size={14} /> Feedback
          </button>
        </div>
      </div>

      {d && (
        <Drawer open={panel === 'practice'}>
          <div data-lenis-prevent className="max-h-[min(60vh,34rem)] overflow-auto pr-1 [scrollbar-width:thin]">
            {!d.questions.length && <p className="text-muted">No more questions yet.</p>}
            {d.questions.map((q) => (
              <Practice key={q.id} item={q} />
            ))}
            <Pager page={page} setPage={setPage} count={d.questions.length} size={5} />
          </div>
        </Drawer>
      )}

      <Drawer open={panel === 'feedback'}>
        <div className="space-y-4">
          {d && (
            <div className="flex items-center justify-between gap-4 px-1">
              <div>
                <p className="font-medium">Email updates</p>
                <p className="text-xs text-muted">New features and practice questions, now and then.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={d.subscribed}
                aria-label="Send me AceNext updates by email"
                disabled={action.busy}
                onClick={() =>
                  action.run(async () => {
                    await send('/subscription', { subscribed: !d.subscribed }, 'PUT')
                    feed.reload()
                  }, 'Preference updated')
                }
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${d.subscribed ? 'bg-emerald-500' : 'bg-line'}`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${d.subscribed ? 'translate-x-5' : ''}`}
                />
              </button>
            </div>
          )}
          <div className="rounded-lg border border-line bg-bg transition focus-within:border-fg/30">
            <textarea
              className="block w-full resize-none bg-transparent p-3 outline-none placeholder:text-muted"
              rows={3}
              placeholder="Share feedback without personal or sensitive details"
              maxLength={5000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="flex items-center justify-between border-t border-line px-3 py-2">
              <span className="text-xs text-muted tabular-nums">{message.length} / 5000</span>
              <button
                type="button"
                className="h-8 rounded-full bg-fg px-4 text-[13px] font-semibold text-bg transition hover:opacity-85 disabled:opacity-40"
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
            </div>
          </div>
          {action.info}
        </div>
      </Drawer>
    </div>
  )
}
