import { Eye } from 'lucide-react'

const LEVEL: Record<string, string> = {
  easy: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  medium: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  hard: 'bg-red-500/10 text-red-700 dark:text-red-400',
}

// Answers are often code; keep their indentation and use a monospace font.
const looksLikeCode = (text: string) =>
  /^(def |class |function |const |let |import |public |#include)|^\s{2,}\S|[{};]\s*$/m.test(text)

type PracticeItem = {
  company: string
  role: string
  category: string
  difficulty: string
  question: string
  publish_at: string | null
}

type Props = {
  item: PracticeItem
  answer?: { answer: string; explanation: string }
  onReveal?: () => void
  revealing?: boolean
}

/** One daily practice question as members see it. The admin editor uses it as a live preview. */
export function PracticeCard({ item, answer, onReveal, revealing }: Props) {
  return (
    <article className="border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <span className="font-semibold text-fg">{item.company || 'Company'}</span>
        <span>· {item.role || 'Role'}</span>
        <span>· {item.category || 'Topic'}</span>
        <span className={`rounded-full px-2 py-0.5 font-medium capitalize ${LEVEL[item.difficulty.toLowerCase()] ?? 'bg-panel'}`}>
          {item.difficulty}
        </span>
        {item.publish_at && <span className="ml-auto tabular-nums">{new Date(item.publish_at).toLocaleDateString()}</span>}
      </div>

      <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap">
        {item.question || <span className="text-muted">The question appears here.</span>}
      </p>

      {answer ? (
        <div className="mt-4 space-y-3">
          <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">Answer</p>
          {looksLikeCode(answer.answer) ? (
            <pre className="overflow-x-auto rounded-xl bg-panel p-4 font-mono text-[13px] leading-relaxed ring-1 ring-line">{answer.answer}</pre>
          ) : (
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{answer.answer}</p>
          )}
          {answer.explanation && (
            <p className="border-l-2 border-accent/40 pl-3 leading-relaxed whitespace-pre-wrap text-muted">{answer.explanation}</p>
          )}
        </div>
      ) : (
        onReveal && (
          <button
            type="button"
            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-soft px-3.5 text-[13px] font-medium text-accent transition hover:brightness-110 disabled:opacity-50"
            disabled={revealing}
            onClick={onReveal}
          >
            <Eye size={14} /> {revealing ? 'Loading…' : 'Show answer'}
          </button>
        )
      )}
    </article>
  )
}
