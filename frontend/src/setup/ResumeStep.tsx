import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { FormMessage } from '../components/FormMessage'
import { STEP_FADE } from '../components/motion'
import { input, label, primaryButton, secondaryButton } from '../components/styles'
import { api, errorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import type { Resume, ResumeProfile } from '../lib/types'
import { ChipList } from './ChipList'
import { Dropzone, Reading, SavedRow, StepHeading } from './parts'

function ProfileForm({ profile, onChange }: { profile: ResumeProfile; onChange: (profile: ResumeProfile) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_160px]">
        <div>
          <label htmlFor="headline" className={label}>Headline</label>
          <input id="headline" value={profile.headline ?? ''} onChange={(e) => onChange({ ...profile, headline: e.target.value })} className={input} placeholder="e.g. Backend developer" />
        </div>
        <div>
          <label htmlFor="years" className={label}>Years of experience</label>
          <input
            id="years"
            type="number"
            min={0}
            max={50}
            value={profile.years_experience ?? ''}
            onChange={(e) => onChange({ ...profile, years_experience: e.target.value === '' ? null : Number(e.target.value) })}
            className={input}
          />
        </div>
      </div>
      <ChipList label="Skills" items={profile.skills} onChange={(skills) => onChange({ ...profile, skills })} />
      {(profile.roles.length > 0 || profile.projects.length > 0) && (
        <div className="grid gap-6 rounded-2xl bg-panel p-5 sm:grid-cols-2">
          {profile.roles.length > 0 && (
            <div>
              <p className="text-sm font-medium">Experience we found</p>
              <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted">
                {profile.roles.map((role) => (
                  <li key={`${role.title}-${role.company}`}>{role.title}{role.company ? ` at ${role.company}` : ''}</li>
                ))}
              </ul>
            </div>
          )}
          {profile.projects.length > 0 && (
            <div>
              <p className="text-sm font-medium">Projects we found</p>
              <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted">
                {profile.projects.map((project) => <li key={project.name}>{project.name}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Step 1: upload a resume (or reuse one), check what we extracted, and confirm it. */
export function ResumeStep({ onConfirmed }: { onConfirmed: (resume: Resume) => void }) {
  const [saved, setSaved] = useState<Resume[]>([])
  const [phase, setPhase] = useState<'choose' | 'reading' | 'review'>('choose')
  const [resume, setResume] = useState<Resume | null>(null)
  const [profile, setProfile] = useState<ResumeProfile | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api<Resume[]>('/resumes').then(setSaved).catch(() => setSaved([]))
  }, [])

  function review(picked: Resume) {
    setResume(picked)
    setProfile(picked.profile)
    setPhase('review')
  }

  async function upload(file: File) {
    setError('')
    setPhase('reading')
    const form = new FormData()
    form.append('file', file)
    try {
      review(await api<Resume>('/resumes', { method: 'POST', body: form }))
    } catch (err) {
      setError(errorMessage(err))
      setPhase('choose')
    }
  }

  async function confirm() {
    if (!resume || !profile) return
    setSaving(true)
    try {
      onConfirmed(await api<Resume>(`/resumes/${resume.id}`, { method: 'PATCH', body: JSON.stringify(profile) }))
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <AnimatePresence mode="wait">
      {phase === 'choose' && (
        <motion.div key="choose" {...STEP_FADE}>
          <StepHeading title="Start with your resume" text="We read it to plan questions about your own projects and experience. You'll check everything before it's used." />
          <Dropzone onFile={upload} onProblem={setError} />
          <div className="mt-4"><FormMessage error={error} /></div>
          {saved.length > 0 && (
            <div className="mt-10">
              <p className="text-sm text-muted">Or use a resume you've uploaded before</p>
              <div className="mt-2 border-t border-line">
                {saved.map((r) => (
                  <SavedRow key={r.id} title={r.filename} detail={`${r.profile.skills.length} skills, added ${formatDate(r.created_at)}`} onPick={() => review(r)} />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {phase === 'reading' && (
        <motion.div key="reading" {...STEP_FADE}>
          <Reading label="Reading your resume. This takes a few seconds." />
        </motion.div>
      )}

      {phase === 'review' && profile && (
        <motion.div key="review" {...STEP_FADE}>
          <StepHeading title="Is this you?" text="This is what we picked up. Fix anything that's wrong or missing: the interviewer only knows what's here." />
          <ProfileForm profile={profile} onChange={setProfile} />
          <div className="mt-4"><FormMessage error={error} /></div>
          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button type="button" onClick={() => setPhase('choose')} className={secondaryButton}>Use a different resume</button>
            <button type="button" onClick={confirm} disabled={saving || profile.skills.length === 0} className={primaryButton}>
              {saving ? 'Saving…' : 'Looks right, continue'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
