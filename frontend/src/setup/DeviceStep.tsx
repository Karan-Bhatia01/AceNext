import { AnimatePresence, motion } from 'framer-motion'
import { CircleCheck, Mic, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FormMessage } from '../components/FormMessage'
import { primaryButton, secondaryButton } from '../components/styles'
import { api, errorMessage } from '../lib/api'
import type { InterviewSettings, Voice } from '../lib/types'
import { useLiveTranscript } from '../media/liveTranscript'
import { CameraPreview } from './CameraPreview'
import { StepHeading } from './parts'

const WORDS_TO_PASS = 3

function Check({ title, done, children }: { title: string; done?: boolean; children: ReactNode }) {
  return (
    <section className="border-t border-line py-7">
      <div className="mb-4 flex items-center gap-2.5">
        <h3 className="text-[19px] font-bold tracking-[-0.01em]">{title}</h3>
        <AnimatePresence>
          {done && (
            <motion.span initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-accent">
              <CircleCheck size={20} />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {children}
    </section>
  )
}

function MicCheck() {
  const { status, transcript, level, error, start, stop } = useLiveTranscript()
  const passed = transcript.split(/\s+/).filter(Boolean).length >= WORDS_TO_PASS

  return (
    <Check title="Microphone" done={passed}>
      <div className="flex flex-wrap items-center gap-4">
        {status === 'listening' ? (
          <button type="button" onClick={stop} className={secondaryButton}>Stop</button>
        ) : (
          <button type="button" onClick={start} disabled={status === 'starting'} className={secondaryButton}>
            <Mic size={16} /> {status === 'starting' ? 'Starting…' : passed ? 'Test again' : 'Test microphone'}
          </button>
        )}
        {/* Live level meter: 24 bars that light up with your voice. */}
        <div aria-hidden="true" className="flex h-8 items-end gap-1">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={`w-1.5 rounded-full transition-colors duration-75 ${level * 24 > i ? 'bg-accent' : 'bg-line'}`} style={{ height: `${30 + (i % 6) * 12}%` }} />
          ))}
        </div>
      </div>
      <p className="mt-4 min-h-14 rounded-2xl bg-panel px-5 py-4 text-[16px] leading-relaxed" aria-live="polite">
        {transcript || <span className="text-muted">{status === 'listening' ? 'Listening… say a sentence, like your name and the role you want.' : 'Press Test microphone and say a sentence. You should see your words here.'}</span>}
      </p>
      <div className="mt-3"><FormMessage error={error} /></div>
    </Check>
  )
}

function SpeakerCheck({ voiceId }: { voiceId: string }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [heard, setHeard] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    api<Voice[]>('/voices')
      .then((voices) => setPreviewUrl(voices.find((v) => v.voice_id === voiceId)?.preview_url ?? null))
      .catch(() => setPreviewUrl(null))
    return () => audio.current?.pause()
  }, [voiceId])

  function play() {
    if (!previewUrl) return
    audio.current?.pause()
    audio.current = new Audio(previewUrl)
    audio.current.play()
    setHeard(true)
  }

  return (
    <Check title="Speakers" done={heard}>
      <button type="button" onClick={play} disabled={!previewUrl} className={secondaryButton}>
        <Volume2 size={16} /> Play your interviewer's voice
      </button>
      <p className="mt-3 text-[13px] text-muted">Headphones work best: they stop the interviewer's voice being picked up by your mic.</p>
    </Check>
  )
}

/** Step 4: make sure the mic, speakers and (optionally) camera work, and get consent to record. */
export function DeviceStep({
  settings,
  onBack,
  onFinish,
}: {
  settings: InterviewSettings
  onBack: () => void
  onFinish: (recordingConsent: boolean) => Promise<void>
}) {
  const [consent, setConsent] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [error, setError] = useState('')
  const voice = settings.mode === 'voice'

  async function finish() {
    setFinishing(true)
    setError('')
    try {
      await onFinish(consent)
    } catch (err) {
      setError(errorMessage(err))
      setFinishing(false)
    }
  }

  return (
    <div>
      <StepHeading
        title="Quick check"
        text={voice ? 'Make sure we can hear you, and you can hear the interviewer.' : "You chose typed answers, so there's nothing to set up. Your camera is optional."}
      />

      {voice && <MicCheck />}
      {voice && settings.voice_id && <SpeakerCheck voiceId={settings.voice_id} />}
      <Check title="Camera">
        <div className="max-w-md"><CameraPreview /></div>
      </Check>

      {voice && (
        <label className="flex items-start gap-3 border-t border-line pt-7 text-[15px] leading-relaxed text-muted">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-4 accent-(--accent)" />
          <span>I agree to my spoken answers being transcribed to create my report. Your audio is turned into text as you speak and isn't stored.</span>
        </label>
      )}

      <div className="mt-4"><FormMessage error={error} /></div>
      <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-line pt-8">
        <button type="button" onClick={onBack} className={secondaryButton}>Back</button>
        <button type="button" onClick={finish} disabled={finishing || (voice && !consent)} className={primaryButton}>
          {finishing ? 'Saving…' : 'Finish setup'}
        </button>
      </div>
    </div>
  )
}
