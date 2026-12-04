import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../app/layout/PageHeader'
import { EASE } from '../components/motion'
import { api } from '../lib/api'
import type { Interview, InterviewSettings, Job, Resume } from '../lib/types'
import { DeviceStep } from './DeviceStep'
import { JobStep } from './JobStep'
import { ResumeStep } from './ResumeStep'
import { SettingsStep } from './SettingsStep'

const STEPS = ['Resume', 'Job', 'Interview', 'Check']

const DEFAULT_SETTINGS: InterviewSettings = {
  kind: 'mixed',
  duration_minutes: 5,
  difficulty: 'standard',
  mode: 'voice',
  voice_id: null,
}

function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="mb-12 flex items-center gap-3" aria-label="Setup progress">
      {STEPS.map((name, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={name} className="flex flex-1 items-center gap-3 last:flex-none" aria-current={active ? 'step' : undefined}>
            <span className="flex items-center gap-2.5">
              <motion.span
                animate={{ scale: active ? 1 : 0.9 }}
                className={`flex size-8 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-300 ${done || active ? 'bg-fg text-bg' : 'border border-line text-muted'}`}
              >
                {done ? <Check size={15} strokeWidth={3} /> : i + 1}
              </motion.span>
              <span className={`hidden text-sm font-medium sm:block ${active ? 'text-fg' : 'text-muted'}`}>{name}</span>
            </span>
            {i < STEPS.length - 1 && (
              <span className="relative h-px flex-1 overflow-hidden bg-line">
                <motion.span className="absolute inset-0 origin-left bg-fg" initial={false} animate={{ scaleX: done ? 1 : 0 }} transition={{ duration: 0.5, ease: EASE }} />
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export default function SetupWizard() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [resume, setResume] = useState<Resume | null>(null)
  const [job, setJob] = useState<Job | null>(null)
  const [settings, setSettings] = useState<InterviewSettings>(DEFAULT_SETTINGS)

  function goTo(next: number) {
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  async function finish(recordingConsent: boolean) {
    if (!resume || !job) return
    // Errors are shown by the device step, which called this.
    const interview = await api<Interview>('/interviews', {
      method: 'POST',
      body: JSON.stringify({ resume_id: resume.id, job_id: job.id, settings, recording_consent: recordingConsent }),
    })
    navigate(`/app/interviews/${interview.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Set up an interview" subtitle="Four short steps. Your resume and job are saved for next time." />
      <StepIndicator current={step} />

      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          initial={{ opacity: 0, x: direction * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -40 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {step === 0 && (
            <ResumeStep
              onConfirmed={(confirmed) => {
                setResume(confirmed)
                goTo(1)
              }}
            />
          )}
          {step === 1 && resume && (
            <JobStep
              resumeId={resume.id}
              onConfirmed={(confirmed) => {
                setJob(confirmed)
                goTo(2)
              }}
            />
          )}
          {step === 2 && <SettingsStep value={settings} onChange={setSettings} onBack={() => goTo(1)} onNext={() => goTo(3)} />}
          {step === 3 && <DeviceStep settings={settings} onBack={() => goTo(2)} onFinish={finish} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
