import { motion } from 'framer-motion'
import { useState } from 'react'
import { EASE } from '../../components/motion'
import { formatDate } from '../../lib/format'
import type { InterviewSummary } from '../../lib/types'

const WIDTH = 640
const HEIGHT = 220
const PAD = { top: 20, right: 28, bottom: 32, left: 32 }
const SCORES = [1, 2, 3, 4, 5]

type Point = { x: number; y: number; interview: InterviewSummary }

/**
 * Overall score of each completed interview, oldest to newest, on the 1 to 5 scale. One series,
 * so no legend: the heading names it. Hover or focus a point for its details.
 */
export function ScoreTrend({ interviews }: { interviews: InterviewSummary[] }) {
  const [active, setActive] = useState<number | null>(null)
  const scored = interviews.filter((i) => i.overall !== null).reverse() // API sends newest first

  const plotWidth = WIDTH - PAD.left - PAD.right
  const plotHeight = HEIGHT - PAD.top - PAD.bottom
  const yFor = (score: number) => PAD.top + plotHeight * (1 - (score - 1) / 4)
  const points: Point[] = scored.map((interview, i) => ({
    x: PAD.left + (scored.length === 1 ? plotWidth / 2 : (plotWidth * i) / (scored.length - 1)),
    y: yFor(interview.overall!),
    interview,
  }))
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')
  const last = points[points.length - 1]
  const shown = active === null ? null : points[active]

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full overflow-visible" role="img" aria-label="Overall score of each completed interview, oldest to newest">
        {SCORES.map((score) => (
          <g key={score}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={yFor(score)} y2={yFor(score)} className="stroke-line" strokeWidth="1" />
            <text x={PAD.left - 12} y={yFor(score)} dy="0.35em" textAnchor="end" className="fill-muted text-[12px]">{score}</text>
          </g>
        ))}

        {shown && <line x1={shown.x} x2={shown.x} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="stroke-muted" strokeWidth="1" strokeDasharray="3 3" />}

        <motion.path
          d={path}
          fill="none"
          className="stroke-accent"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: EASE }}
        />

        {points.map((point, i) => (
          <g key={point.interview.id}>
            <motion.circle
              cx={point.x}
              cy={point.y}
              r={active === i ? 6 : 4.5}
              className="fill-accent stroke-bg"
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3 + i * 0.08, type: 'spring', stiffness: 400, damping: 20 }}
            />
            {/* A wide invisible target per point, so hovering is easy. */}
            <rect
              x={point.x - plotWidth / Math.max(points.length, 2) / 2}
              y={PAD.top}
              width={plotWidth / Math.max(points.length, 2)}
              height={plotHeight}
              fill="transparent"
              tabIndex={0}
              aria-label={`${formatDate(point.interview.created_at, { withYear: false })}: ${point.interview.overall} out of 5`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="cursor-pointer outline-none"
            />
          </g>
        ))}

        {last && active === null && (
          <text x={last.x} y={last.y - 14} textAnchor="middle" className="fill-fg text-[13px] font-semibold">{last.interview.overall}</text>
        )}
        {points.length > 0 && (
          <>
            <text x={points[0].x} y={HEIGHT - 8} textAnchor="start" className="fill-muted text-[12px]">{formatDate(points[0].interview.created_at, { withYear: false })}</text>
            {points.length > 1 && <text x={last.x} y={HEIGHT - 8} textAnchor="end" className="fill-muted text-[12px]">{formatDate(last.interview.created_at, { withYear: false })}</text>}
          </>
        )}
      </svg>

      {shown && (
        <div
          role="status"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-raised px-3 py-2 text-sm shadow-lg"
          style={{ left: `${(shown.x / WIDTH) * 100}%`, top: `${(shown.y / HEIGHT) * 100}%`, marginTop: -12 }}
        >
          <p className="font-semibold">{shown.interview.overall} / 5</p>
          <p className="text-muted">{shown.interview.role ?? 'Interview'}, {formatDate(shown.interview.created_at, { withYear: false })}</p>
        </div>
      )}

      {/* The same data as a table, for screen readers. */}
      <table className="sr-only">
        <caption>Overall score by interview</caption>
        <thead><tr><th>Date</th><th>Role</th><th>Score out of 5</th></tr></thead>
        <tbody>
          {scored.map((i) => (
            <tr key={i.id}><td>{formatDate(i.created_at, { withYear: false })}</td><td>{i.role}</td><td>{i.overall}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
