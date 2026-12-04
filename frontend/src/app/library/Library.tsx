import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { DeleteButton } from '../../components/DeleteButton'
import { FormMessage } from '../../components/FormMessage'
import { api, errorMessage } from '../../lib/api'
import { formatDate } from '../../lib/format'
import type { Job, Resume } from '../../lib/types'
import { PageHeader } from '../layout/PageHeader'

function Row({ title, detail, onDelete, deleteLabel }: { title: string; detail: string; onDelete: () => Promise<void>; deleteLabel: string }) {
  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="flex items-center justify-between gap-4 overflow-hidden border-b border-line py-4">
      <span className="min-w-0">
        <span className="block truncate font-medium">{title}</span>
        <span className="block truncate text-sm text-muted">{detail}</span>
      </span>
      <DeleteButton label={deleteLabel} onDelete={onDelete} />
    </motion.li>
  )
}

function Section({ title, empty, children, count }: { title: string; empty: string; children: ReactNode; count: number }) {
  return (
    <section className="mt-12">
      <h2 className="text-[22px] font-bold tracking-[-0.02em]">{title}</h2>
      {count === 0 ? (
        <p className="mt-3 text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 border-t border-line">
          <AnimatePresence initial={false}>{children}</AnimatePresence>
        </ul>
      )}
    </section>
  )
}

/** Saved resumes and job descriptions. Deleting one keeps past interviews and reports. */
export default function Library() {
  const [resumes, setResumes] = useState<Resume[] | null>(null)
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Resume[]>('/resumes').then(setResumes).catch(() => setResumes([]))
    api<Job[]>('/jobs').then(setJobs).catch(() => setJobs([]))
  }, [])

  async function removeResume(id: string) {
    setError('')
    try {
      await api(`/resumes/${id}`, { method: 'DELETE' })
      setResumes((list) => list?.filter((r) => r.id !== id) ?? null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function removeJob(id: string) {
    setError('')
    try {
      await api(`/jobs/${id}`, { method: 'DELETE' })
      setJobs((list) => list?.filter((j) => j.id !== id) ?? null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (!resumes || !jobs) return null

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Library" subtitle="Resumes and job descriptions you've saved. Deleting one keeps your past interviews and reports." />
      <div className="mb-4"><FormMessage error={error} /></div>

      <Section title="Resumes" count={resumes.length} empty="No resumes yet. Upload one when you set up an interview.">
        {resumes.map((resume) => (
          <Row
            key={resume.id}
            title={resume.filename}
            detail={`${resume.profile.skills.length} skills, added ${formatDate(resume.created_at)}${resume.confirmed ? '' : ', not confirmed'}`}
            onDelete={() => removeResume(resume.id)}
            deleteLabel={`Delete ${resume.filename}`}
          />
        ))}
      </Section>

      <Section title="Job descriptions" count={jobs.length} empty="No job descriptions yet. Paste one when you set up an interview.">
        {jobs.map((job) => (
          <Row
            key={job.id}
            title={job.requirements.title}
            detail={`${job.requirements.company ?? 'Company not stated'}, added ${formatDate(job.created_at)}`}
            onDelete={() => removeJob(job.id)}
            deleteLabel={`Delete the ${job.requirements.title} job description`}
          />
        ))}
      </Section>
    </div>
  )
}
