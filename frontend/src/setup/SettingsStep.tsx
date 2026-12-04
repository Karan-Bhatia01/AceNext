import { motion } from 'framer-motion'
import { Check, Keyboard, Mic, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Segmented } from '../components/Segmented'
import { primaryButton, secondaryButton } from '../components/styles'
import { api } from '../lib/api'
import type { InterviewSettings, Voice } from '../lib/types'
import { StepHeading } from './parts'

function Field({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-line py-6 sm:grid-cols-[220px_1fr] sm:gap-8">
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm text-muted">{hint}</p>
      </div>
      <div>{children}</div>
    </div>
  )
}

function VoicePicker({ voices, selected, onSelect }: { voices: Voice[]; selected: string | null; onSelect: (id: string) => void }) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)

  useEffect(() => () => audio.current?.pause(), [])

  function preview(voice: Voice) {
    audio.current?.pause()
    if (playing === voice.voice_id) {
      setPlaying(null)
      return
    }
    audio.current = new Audio(voice.preview_url)
    audio.current.onended = () => setPlaying(null)
    audio.current.play()
    setPlaying(voice.voice_id)
  }

  return (
    <div role="radiogroup" aria-label="Interviewer voice" className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
      {voices.map((voice) => {
        const isSelected = voice.voice_id === selected
        return (
          <div key={voice.voice_id} className={`relative flex items-center gap-3 rounded-2xl border p-3 transition-colors ${isSelected ? 'border-fg' : 'border-line hover:border-muted'}`}>
            <button
              type="button"
              onClick={() => preview(voice)}
              aria-label={`${playing === voice.voice_id ? 'Stop' : 'Play'} ${voice.name}'s voice`}
              className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full bg-panel text-fg hover:bg-line"
            >
              {playing === voice.voice_id ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button type="button" role="radio" aria-checked={isSelected} onClick={() => onSelect(voice.voice_id)} className="min-w-0 flex-1 text-left after:absolute after:inset-0">
              <span className="block font-medium">{voice.name}</span>
              <span className="block truncate text-[13px] text-muted">{voice.description}</span>
            </button>
            {isSelected && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex size-5 items-center justify-center rounded-full bg-fg text-bg">
                <Check size={12} strokeWidth={3} />
              </motion.span>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Step 3: what kind of interview, how long, how hard, and voice or text. */
export function SettingsStep({
  value,
  onChange,
  onBack,
  onNext,
}: {
  value: InterviewSettings
  onChange: (settings: InterviewSettings) => void
  onBack: () => void
  onNext: () => void
}) {
  const [voices, setVoices] = useState<Voice[]>([])
  const [voicesError, setVoicesError] = useState(false)

  useEffect(() => {
    api<Voice[]>('/voices').then(setVoices).catch(() => setVoicesError(true))
  }, [])

  const set = <K extends keyof InterviewSettings>(key: K, next: InterviewSettings[K]) => onChange({ ...value, [key]: next })
  // Until the user picks one, the first voice counts as chosen.
  const voiceId = value.voice_id ?? voices[0]?.voice_id ?? null
  const canContinue = value.mode === 'text' || Boolean(voiceId)

  function next() {
    onChange({ ...value, voice_id: value.mode === 'voice' ? voiceId : null })
    onNext()
  }

  return (
    <div>
      <StepHeading title="Shape the interview" text="Choose what to practise and how. You can set up a different one any time." />

      <Field title="Type" hint="What the questions focus on.">
        <Segmented
          label="Interview type"
          value={value.kind}
          onChange={(kind) => set('kind', kind)}
          options={[
            { value: 'technical', label: 'Technical' },
            { value: 'behavioural', label: 'Behavioural' },
            { value: 'mixed', label: 'Mixed' },
          ]}
        />
      </Field>

      <Field title="Length" hint="Short sessions for now, while AceNext runs on free plans.">
        <Segmented
          label="Length"
          value={value.duration_minutes}
          onChange={(minutes) => set('duration_minutes', minutes)}
          options={[
            { value: 3, label: '3 min' },
            { value: 5, label: '5 min' },
          ]}
        />
      </Field>

      <Field title="Difficulty" hint="Tough pushes back harder on vague answers.">
        <Segmented
          label="Difficulty"
          value={value.difficulty}
          onChange={(difficulty) => set('difficulty', difficulty)}
          options={[
            { value: 'warm-up', label: 'Warm-up' },
            { value: 'standard', label: 'Standard' },
            { value: 'tough', label: 'Tough' },
          ]}
        />
      </Field>

      <Field title="How you answer" hint="Voice feels most like the real thing.">
        <Segmented
          label="Answer mode"
          value={value.mode}
          onChange={(mode) => set('mode', mode)}
          options={[
            { value: 'voice', label: 'Speak', icon: <Mic size={15} /> },
            { value: 'text', label: 'Type', icon: <Keyboard size={15} /> },
          ]}
        />
      </Field>

      {value.mode === 'voice' && (
        <Field title="Interviewer voice" hint="Press play to hear each one.">
          {voicesError ? (
            <p className="text-sm text-danger">Couldn't load voices right now. You can still choose typed answers.</p>
          ) : (
            <VoicePicker voices={voices} selected={voiceId} onSelect={(id) => set('voice_id', id)} />
          )}
        </Field>
      )}

      <div className="mt-4 flex flex-wrap justify-between gap-3 border-t border-line pt-8">
        <button type="button" onClick={onBack} className={secondaryButton}>Back</button>
        <button type="button" onClick={next} disabled={!canContinue} className={primaryButton}>Continue</button>
      </div>
    </div>
  )
}
