import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../app/layout/PageHeader'
import { EASE } from '../components/motion'
import { Segmented } from '../components/Segmented'
import { api } from '../lib/api'
import type { Interview, InterviewSettings, Job, Resume } from '../lib/types'
import { DeviceStep } from './DeviceStep'
import { JobStep } from './JobStep'
import { PresetStep, type PresetSelection } from './PresetStep'
import { ResumeStep } from './ResumeStep'
import { SettingsStep } from './SettingsStep'

type SourceMode = 'custom' | 'preset'

const CUSTOM_STEPS = ['Resume', 'Job', 'Interview', 'Check']
const PRESET_STEPS = ['Company', 'Interview', 'Check']

const DEFAULT_SETTINGS: InterviewSettings = {
  kind: 'mixed',
  duration_minutes: 5,
  difficulty: 'standard',
  mode: 'voice',
  voice_id: null,
}

function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mb-12 flex items-center gap-3" aria-label="Setup progress">
      {steps.map((name, i) => {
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
            {i < steps.length - 1 && (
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
  const [source, setSource] = useState<SourceMode>('custom')
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [resume, setResume] = useState<Resume | null>(null)
  const [job, setJob] = useState<Job | null>(null)
  const [preset, setPreset] = useState<PresetSelection | null>(null)
  const [settings, setSettings] = useState<InterviewSettings>(DEFAULT_SETTINGS)

  const steps = source === 'preset' ? PRESET_STEPS : CUSTOM_STEPS

  function switchSource(next: SourceMode) {
    if (next === source) return
    setSource(next)
    setDirection(-1)
    setStep(0)
  }

  function goTo(next: number) {
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  async function finish(recordingConsent: boolean) {
    const payload =
      source === 'preset' && preset
        ? {
            resume_id: null,
            job_id: null,
            settings: {
              ...settings,
              preset_company: preset.companyId,
              preset_role: preset.role,
              include_behavioural: preset.includeBehavioural,
            },
            recording_consent: recordingConsent,
          }
        : resume && job
          ? {
              resume_id: resume.id,
              job_id: job.id,
              settings: {
                ...settings,
                preset_company: null,
                preset_role: null,
                include_behavioural: false,
              },
              recording_consent: recordingConsent,
            }
          : null

    if (!payload) return
    // Errors are shown by the device step, which called this.
    const interview = await api<Interview>('/interviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    navigate(`/app/interviews/${interview.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Set up an interview" subtitle="Use your resume and a job description, or pick a company question bank." />

      <div className="mb-8">
        <Segmented
          label="Interview source"
          value={source}
          onChange={switchSource}
          options={[
            { value: 'custom', label: 'Resume & job' },
            { value: 'preset', label: 'Company preset' },
          ]}
        />
      </div>

      <StepIndicator steps={steps} current={step} />

      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={`${source}-${step}`}
          custom={direction}
          initial={{ opacity: 0, x: direction * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -40 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {source === 'custom' && step === 0 && (
            <ResumeStep
              onConfirmed={(confirmed) => {
                setResume(confirmed)
                goTo(1)
              }}
            />
          )}
          {source === 'custom' && step === 1 && resume && (
            <JobStep
              resumeId={resume.id}
              onConfirmed={(confirmed) => {
                setJob(confirmed)
                goTo(2)
              }}
            />
          )}
          {source === 'custom' && step === 2 && (
            <SettingsStep value={settings} onChange={setSettings} onBack={() => goTo(1)} onNext={() => goTo(3)} />
          )}
          {source === 'custom' && step === 3 && (
            <DeviceStep settings={settings} onBack={() => goTo(2)} onFinish={finish} />
          )}

          {source === 'preset' && step === 0 && (
            <PresetStep
              initial={preset}
              onConfirmed={(picked) => {
                setPreset(picked)
                setSettings((prev) => ({
                  ...prev,
                  kind: picked.includeBehavioural ? 'mixed' : 'technical',
                }))
                goTo(1)
              }}
            />
          )}
          {source === 'preset' && step === 1 && (
            <SettingsStep value={settings} onChange={setSettings} onBack={() => goTo(0)} onNext={() => goTo(2)} />
          )}
          {source === 'preset' && step === 2 && (
            <DeviceStep settings={settings} onBack={() => goTo(1)} onFinish={finish} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
