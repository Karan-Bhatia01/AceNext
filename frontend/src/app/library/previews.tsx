import { Download } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { api, apiBlob, errorMessage } from '../../lib/api'
import { formatDate } from '../../lib/format'
import type { Job, JobDetail, Resume, ResumeDetail } from '../../lib/types'
import { PdfPages, type FitScales } from './PdfViewer'
import { PdfToolbar, type FitMode } from './PdfToolbar'
import { PreviewModal } from './PreviewModal'
import { usePdfDocument } from './usePdfDocument'

const MIN_ZOOM = 0.25
const MAX_ZOOM = 3

function Message({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p className={`p-10 text-center text-sm ${error ? 'text-danger' : 'text-muted'}`}>{children}</p>
}

/** A white page on the grey canvas, for documents that are text rather than a PDF. */
function Sheet({ children }: { children: ReactNode }) {
  return (
    <div data-lenis-prevent className="h-full overflow-auto p-6 sm:p-12">
      <article className="mx-auto max-w-[820px] bg-white px-8 py-10 text-[15px] leading-relaxed text-neutral-800 shadow-[0_10px_40px_-12px_rgb(0_0_0/0.35)] ring-1 ring-black/5 sm:px-14 sm:py-14">
        {children}
      </article>
    </div>
  )
}

function SaveButton({ url, fileName, label }: { url: string; fileName: string; label: string }) {
  return (
    <a href={url} download={fileName} className="flex h-9 items-center gap-2 rounded-full bg-fg px-4 text-[13px] font-semibold text-bg transition hover:opacity-85">
      <Download size={14} />
      {label}
    </a>
  )
}

/** Fetches the original file once and turns it into a URL the page can show and download. */
function useFileUrl(resumeId: string) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let objectUrl = ''
    apiBlob(`/resumes/${resumeId}/file`)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch((err) => setError(errorMessage(err)))
    return () => URL.revokeObjectURL(objectUrl)
  }, [resumeId])

  return { url, error }
}

/** Zoom state: follows "fit width" or "fit page" until the user picks a zoom level themselves. */
function useZoom() {
  const [mode, setMode] = useState<FitMode>('page')
  const [custom, setCustom] = useState(1)
  const [fit, setFit] = useState<FitScales>({ width: 1, page: 1 })
  const scale = mode === 'custom' ? custom : fit[mode]

  function zoomBy(step: number) {
    setCustom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((scale + step) * 10) / 10)))
    setMode('custom')
  }

  return { mode, scale, setMode, setFit, zoomBy }
}

function PdfResume({ resume, open, onClose }: { resume: Resume; open: boolean; onClose: () => void }) {
  const file = useFileUrl(resume.id)
  const { doc, error } = usePdfDocument(file.url)
  const zoom = useZoom()
  const [page, setPage] = useState(1)

  let body: ReactNode
  if (file.error || error) body = <Message error>{file.error || error}</Message>
  else if (!doc) body = <Message>Loading preview…</Message>
  else body = <PdfPages doc={doc} scale={zoom.scale} onFit={zoom.setFit} onPageChange={setPage} />

  return (
    <PreviewModal
      open={open}
      title={resume.filename}
      meta={`Resume · ${resume.profile.skills.length} skills · added ${formatDate(resume.created_at)}`}
      onClose={onClose}
      toolbar={
        file.url && (
          <PdfToolbar
            page={page}
            pages={doc?.numPages ?? 1}
            scale={zoom.scale}
            mode={zoom.mode}
            onZoom={zoom.zoomBy}
            onMode={zoom.setMode}
            fileUrl={file.url}
            fileName={resume.filename}
          />
        )
      }
    >
      {body}
    </PreviewModal>
  )
}

/** Browsers can't display Word files, so we show the text we read from it on a page. */
function WordResume({ resume, open, onClose }: { resume: Resume; open: boolean; onClose: () => void }) {
  const file = useFileUrl(resume.id)
  const [detail, setDetail] = useState<ResumeDetail | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<ResumeDetail>(`/resumes/${resume.id}`).then(setDetail).catch((err) => setError(errorMessage(err)))
  }, [resume.id])

  return (
    <PreviewModal
      open={open}
      title={resume.filename}
      meta={`Resume · text read from your Word file · added ${formatDate(resume.created_at)}`}
      onClose={onClose}
      toolbar={file.url && <SaveButton url={file.url} fileName={resume.filename} label="Download" />}
    >
      {error && <Message error>{error}</Message>}
      {!error && !detail && <Message>Loading preview…</Message>}
      {detail && (
        <Sheet>
          <p className="whitespace-pre-wrap">{detail.text}</p>
        </Sheet>
      )}
    </PreviewModal>
  )
}

export function ResumePreview({ resume, open, onClose }: { resume: Resume | null; open: boolean; onClose: () => void }) {
  if (!resume) return null
  const Preview = resume.filename.toLowerCase().endsWith('.pdf') ? PdfResume : WordResume
  return <Preview key={resume.id} resume={resume} open={open} onClose={onClose} />
}

function Chips({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div className="mt-5">
      <p className="text-[12px] font-semibold tracking-wide text-neutral-500 uppercase">{label}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span key={item} className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-[13px]">{item}</span>
        ))}
      </div>
    </div>
  )
}

function JobSheet({ job }: { job: Job }) {
  const [detail, setDetail] = useState<JobDetail | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<JobDetail>(`/jobs/${job.id}`).then(setDetail).catch((err) => setError(errorMessage(err)))
  }, [job.id])

  if (error) return <Message error>{error}</Message>
  if (!detail) return <Message>Loading preview…</Message>

  const { requirements } = job
  return (
    <Sheet>
      <h3 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-neutral-900">{requirements.title}</h3>
      <p className="mt-1 text-neutral-500">
        {[requirements.company, requirements.seniority].filter(Boolean).join(' · ') || 'Company not stated'}
      </p>
      <Chips label="Must have" items={requirements.must_have} />
      <Chips label="Nice to have" items={requirements.nice_to_have} />
      <hr className="my-8 border-neutral-200" />
      <p className="whitespace-pre-wrap">{detail.jd_text}</p>
    </Sheet>
  )
}

export function JobPreview({ job, open, onClose }: { job: Job | null; open: boolean; onClose: () => void }) {
  if (!job) return null
  return (
    <PreviewModal
      open={open}
      title={job.requirements.title}
      meta={`Job description · ${job.requirements.company ?? 'Company not stated'} · added ${formatDate(job.created_at)}`}
      onClose={onClose}
    >
      <JobSheet key={job.id} job={job} />
    </PreviewModal>
  )
}
