import { AnimatePresence, motion } from 'framer-motion'
import { Check, Minus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { FormMessage } from '../components/FormMessage'
import { STEP_FADE } from '../components/motion'
import { input, label, primaryButton, secondaryButton } from '../components/styles'
import { api, errorMessage } from '../lib/api'
import type { Coverage, Job, JobRequirements } from '../lib/types'
import { ChipList } from './ChipList'
import { Reading, SavedRow, StepHeading } from './parts'

const MIN_JD_LENGTH = 50

function CoverageList({ title, covered, missing }: { title: string; covered: string[]; missing: string[] }) {
  if (!covered.length && !missing.length) return null
  return (
    <div>
      <p className="text-sm font-medium">{title}: {covered.length} of {covered.length + missing.length} on your resume</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {covered.map((skill) => (
          <li key={skill} className="flex items-center gap-1.5 rounded-full bg-soft px-3 py-1.5 text-sm text-accent"><Check size={13} />{skill}</li>
        ))}
        {missing.map((skill) => (
          <li key={skill} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm text-muted"><Minus size={13} />{skill}</li>
        ))}
      </ul>
    </div>
  )
}

/** Step 2: paste a job description (or reuse one), check the requirements, see how the resume covers them. */
export function JobStep({ resumeId, onConfirmed }: { resumeId: string; onConfirmed: (job: Job) => void }) {
  const [saved, setSaved] = useState<Job[]>([])
  const [phase, setPhase] = useState<'choose' | 'reading' | 'review'>('choose')
  const [jdText, setJdText] = useState('')
  const [job, setJob] = useState<Job | null>(null)
  const [requirements, setRequirements] = useState<JobRequirements | null>(null)
  const [coverage, setCoverage] = useState<Coverage | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api<Job[]>('/jobs').then(setSaved).catch(() => setSaved([]))
  }, [])

  const loadCoverage = useCallback(
    (jobId: string) => api<Coverage>(`/jobs/${jobId}/coverage?resume_id=${resumeId}`).then(setCoverage).catch(() => setCoverage(null)),
    [resumeId],
  )

  function review(picked: Job) {
    setJob(picked)
    setRequirements(picked.requirements)
    setPhase('review')
    loadCoverage(picked.id)
  }

  async function read() {
    setError('')
    setPhase('reading')
    try {
      review(await api<Job>('/jobs', { method: 'POST', body: JSON.stringify({ jd_text: jdText }) }))
    } catch (err) {
      setError(errorMessage(err))
      setPhase('choose')
    }
  }

  async function save(): Promise<Job | null> {
    if (!job || !requirements) return null
    const updated = await api<Job>(`/jobs/${job.id}`, { method: 'PATCH', body: JSON.stringify(requirements) })
    setJob(updated)
    return updated
  }

  async function recheck() {
    try {
      const updated = await save()
      if (updated) await loadCoverage(updated.id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function confirm() {
    setSaving(true)
    try {
      const updated = await save()
      if (updated) onConfirmed(updated)
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <AnimatePresence mode="wait">
      {phase === 'choose' && (
        <motion.div key="choose" {...STEP_FADE}>
          <StepHeading title="Now, the job you want" text="Paste the job description. We'll pull out the role and the skills it asks for, so the interview matches it." />
          <label htmlFor="jd" className="sr-only">Job description</label>
          <textarea
            id="jd"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            rows={9}
            placeholder="Paste the full job description here…"
            className={`${input} resize-y leading-relaxed`}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <FormMessage error={error} />
            <button type="button" onClick={read} disabled={jdText.trim().length < MIN_JD_LENGTH} className={`${primaryButton} ml-auto`}>
              Read job description
            </button>
          </div>
          {saved.length > 0 && (
            <div className="mt-10">
              <p className="text-sm text-muted">Or use a job you've added before</p>
              <div className="mt-2 border-t border-line">
                {saved.map((j) => (
                  <SavedRow key={j.id} title={j.requirements.title} detail={j.requirements.company ?? 'Company not stated'} onPick={() => review(j)} />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {phase === 'reading' && (
        <motion.div key="reading" {...STEP_FADE}>
          <Reading label="Reading the job description…" />
        </motion.div>
      )}

      {phase === 'review' && requirements && (
        <motion.div key="review" {...STEP_FADE}>
          <StepHeading title="Check the role" text="Correct anything we got wrong. Skills you add or remove change what the interview focuses on." />
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label htmlFor="title" className={label}>Role</label>
                <input id="title" value={requirements.title} onChange={(e) => setRequirements({ ...requirements, title: e.target.value })} className={input} />
              </div>
              <div>
                <label htmlFor="company" className={label}>Company</label>
                <input id="company" value={requirements.company ?? ''} onChange={(e) => setRequirements({ ...requirements, company: e.target.value || null })} className={input} />
              </div>
              <div>
                <label htmlFor="seniority" className={label}>Seniority</label>
                <input id="seniority" value={requirements.seniority ?? ''} onChange={(e) => setRequirements({ ...requirements, seniority: e.target.value || null })} className={input} placeholder="e.g. Fresher, Senior" />
              </div>
            </div>
            <ChipList label="Must-have skills" items={requirements.must_have} onChange={(must_have) => setRequirements({ ...requirements, must_have })} />
            <ChipList label="Nice-to-have skills" items={requirements.nice_to_have} onChange={(nice_to_have) => setRequirements({ ...requirements, nice_to_have })} />
          </div>

          {coverage && (
            <div className="mt-8 flex flex-col gap-5 rounded-[22px] bg-panel p-6">
              <div className="flex items-baseline justify-between gap-4">
                <p className="font-display text-[20px] font-bold">How your resume covers this job</p>
                <button type="button" onClick={recheck} className="text-sm text-muted hover:text-fg">Recheck</button>
              </div>
              <CoverageList title="Must-have" {...coverage.must_have} />
              <CoverageList title="Nice-to-have" {...coverage.nice_to_have} />
              <p className="text-[13px] text-muted">A skill counts as covered when it's written in your resume. Missing ones are worth preparing for.</p>
            </div>
          )}

          <div className="mt-4"><FormMessage error={error} /></div>
          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button type="button" onClick={() => setPhase('choose')} className={secondaryButton}>Use a different job</button>
            <button type="button" onClick={confirm} disabled={saving || !requirements.title.trim()} className={primaryButton}>
              {saving ? 'Saving…' : 'Looks right, continue'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
