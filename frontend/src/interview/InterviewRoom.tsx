import { AnimatePresence, motion } from 'framer-motion'
import { Headphones, Keyboard, Loader2, Mic } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FormMessage } from '../components/FormMessage'
import { LogoMark } from '../components/Logo'
import { EASE } from '../components/motion'
import { input, primaryButton, secondaryButton } from '../components/styles'
import { api } from '../lib/api'
import type { Job } from '../lib/types'
import { currentQuestion, useInterviewRoom, type Phase } from './useInterviewRoom'
import { VoiceWave } from './VoiceWave'

const QUESTIONS_FOR_LENGTH: Record<number, number> = { 3: 2, 5: 3 }
const PHASE_LABEL: Partial<Record<Phase, string>> = { speaking: 'Interviewer speaking', listening: 'Listening', thinking: 'Thinking' }

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="grid-paper flex min-h-screen items-center justify-center px-6">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="w-full max-w-xl text-center">
        {children}
      </motion.div>
    </div>
  )
}

/** A small mirror of your camera. The video only plays here; nothing is uploaded. */
function SelfView({ stream }: { stream: MediaStream }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (video.current) video.current.srcObject = stream
  }, [stream])
  return (
    <video
      ref={video}
      autoPlay
      muted
      playsInline
      aria-label="Your camera"
      className="fixed bottom-24 left-5 hidden aspect-[4/3] w-44 -scale-x-100 rounded-2xl border border-line object-cover shadow-lg sm:block"
    />
  )
}

function TypedAnswer({
  value,
  onChange,
  onSend,
  disabled,
}: {
  value: string
  onChange: (text: string) => void
  onSend: (text: string) => void
  disabled: boolean
}) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        onSend(value.trim())
      }}
    >
      <label htmlFor="typed-answer" className="sr-only">Type your answer</label>
      <textarea id="typed-answer" rows={4} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder="Type your answer…" className={`${input} resize-none text-[16px] leading-relaxed`} />
      <button type="submit" disabled={disabled || !value.trim()} className={`${primaryButton} self-end`}>Send answer</button>
    </form>
  )
}

export default function InterviewRoom() {
  const { interviewId = '' } = useParams()
  const room = useInterviewRoom(interviewId)
  const [jobRole, setJobRole] = useState('')
  const jobId = room.session?.interview.job_id

  useEffect(() => {
    if (jobId) api<Job>(`/jobs/${jobId}`).then((job) => setJobRole(job.requirements.title)).catch(() => setJobRole(''))
  }, [jobId])

  const role = jobRole || room.session?.interview.settings.preset_role || ''

  if (room.phase === 'loading') return <div className="min-h-screen" aria-busy="true" />

  if (room.phase === 'error' || !room.session) {
    return (
      <Centered>
        <p className="text-muted">{room.error || 'Something went wrong.'}</p>
        <Link to="/app" className={`${secondaryButton} mt-6`}>Back to dashboard</Link>
      </Centered>
    )
  }

  const { settings, status } = room.session.interview

  if (room.phase === 'lobby') {
    return (
      <Centered>
        <LogoMark size={40} />
        <h1 className="mt-8 text-[44px] leading-[1.02] font-extrabold tracking-[-0.04em]">{role || 'Your interview'}</h1>
        <p className="mt-3 text-[17px] text-muted">{settings.duration_minutes}-minute {settings.kind} interview</p>
        <ul className="mx-auto mt-10 flex max-w-sm flex-col gap-4 text-left text-[15px] text-muted">
          {settings.mode === 'voice' ? (
            <>
              <li className="flex gap-3"><Mic size={18} className="mt-0.5 shrink-0 text-fg" />Answer out loud. You have 1 minute per question, or press "Next question" to move on early.</li>
              <li className="flex gap-3"><Headphones size={18} className="mt-0.5 shrink-0 text-fg" />Headphones help: your mic won't pick up the interviewer.</li>
            </>
          ) : (
            <li className="flex gap-3"><Keyboard size={18} className="mt-0.5 shrink-0 text-fg" />Type each answer and press Send.</li>
          )}
        </ul>
        <button type="button" onClick={room.begin} disabled={room.starting} className={`${primaryButton} mt-10 px-8 py-4 text-base`}>
          {room.starting && <Loader2 size={18} className="animate-spin" />}
          {room.starting ? 'Starting…' : status === 'live' ? 'Resume interview' : 'Start interview'}
        </button>
      </Centered>
    )
  }

  if (room.phase === 'finished') {
    return (
      <Centered>
        <LogoMark size={40} />
        <h1 className="mt-8 text-[48px] leading-[1.02] font-extrabold tracking-[-0.04em]">That's a wrap.</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">
          Your answers are saved. Your report card looks at every answer and how you delivered it.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link to={`/app/interviews/${interviewId}/report`} className={primaryButton}>See your report card</Link>
          <Link to="/app" className={secondaryButton}>Back to dashboard</Link>
        </div>
      </Centered>
    )
  }

  const totalQuestions = QUESTIONS_FOR_LENGTH[settings.duration_minutes] ?? 3
  const question = currentQuestion(room.session.turns)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark size={24} />
          <span className="truncate text-sm text-muted">{role}</span>
        </div>
        <div className="flex gap-1.5" role="img" aria-label={`Question ${question + 1} of ${totalQuestions}`}>
          {Array.from({ length: totalQuestions }, (_, i) => (
            <span key={i} className={`h-1 w-7 rounded-full transition-colors duration-500 ${i < question ? 'bg-fg' : i === question ? 'bg-accent' : 'bg-line'}`} />
          ))}
        </div>
        <div className="flex items-center gap-4 text-sm">
          {room.phase === 'listening' && (
            <span
              aria-label="Time left for this question"
              className={`tabular-nums font-medium ${room.questionSecondsLeft <= 10 ? 'text-danger' : 'text-accent'}`}
            >
              Q {clock(room.questionSecondsLeft)}
            </span>
          )}
          <span aria-label="Elapsed interview time" className="tabular-nums text-muted">
            {clock(room.elapsedSeconds)}
          </span>
          <button type="button" onClick={room.end} className="rounded-full bg-danger px-4 py-2 font-medium text-white transition hover:brightness-110">End</button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-6 py-12">
        <div className="flex flex-col items-center gap-3">
          <VoiceWave phase={room.phase} micLevel={room.micLevel} />
          <p className="text-sm text-muted" aria-live="polite">{PHASE_LABEL[room.phase]}</p>
        </div>

        <AnimatePresence mode="wait">
          <motion.h1
            key={room.caption}
            initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="text-center text-[clamp(26px,3.4vw,40px)] leading-[1.2] font-bold tracking-[-0.025em]"
          >
            {room.caption}
          </motion.h1>
        </AnimatePresence>

        <section aria-label="Your answer" className="min-h-28">
          {room.typing ? (
            <TypedAnswer value={room.typedText} onChange={room.setTypedText} onSend={room.submit} disabled={room.phase !== 'listening'} />
          ) : (
            <p className="rounded-[22px] bg-panel px-6 py-5 text-[18px] leading-relaxed" aria-live="polite">
              {room.answer || <span className="text-muted">{room.phase === 'listening' ? 'Start speaking when you are ready…' : 'Your answer will appear here as you speak.'}</span>}
            </p>
          )}
          <div className="mt-3"><FormMessage error={room.error} /></div>
        </section>
      </main>

      {room.cameraStream && <SelfView stream={room.cameraStream} />}

      <footer className="flex flex-wrap items-center justify-center gap-3 border-t border-line px-6 py-5">
        {room.phase === 'speaking' && (
          <button type="button" onClick={room.skipVoice} className={secondaryButton}>Skip to answering</button>
        )}
        {room.phase === 'listening' && (
          <>
            <button type="button" onClick={() => room.submit('')} className={secondaryButton}>Skip question</button>
            {room.failedAnswer !== null ? (
              <button type="button" onClick={() => room.submit(room.failedAnswer ?? '')} className={primaryButton}>Try sending again</button>
            ) : (
              !room.typing && (
                <button type="button" onClick={() => room.submit(room.answer)} disabled={!room.answer} className={primaryButton}>Next question</button>
              )
            )}
            {!room.typing && (
              <button type="button" onClick={room.switchToTyping} className="px-3 py-2 text-sm text-muted hover:text-fg">Type instead</button>
            )}
          </>
        )}
        {room.phase === 'thinking' && <p className="py-3 text-sm text-muted">The interviewer is thinking…</p>}
      </footer>
    </div>
  )
}
