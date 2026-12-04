import { motion } from 'framer-motion'
import { FileUp } from 'lucide-react'
import { useState, type DragEvent, type ReactNode } from 'react'
import { EASE } from '../components/motion'

export function StepHeading({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-8">
      <h2 className="text-[30px] leading-tight font-extrabold tracking-[-0.03em]">{title}</h2>
      <p className="mt-2 max-w-[36em] text-[16px] leading-relaxed text-muted">{text}</p>
    </div>
  )
}

/** Shown while the AI reads a file: a page whose lines get "scanned" by a moving beam. */
export function Reading({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-8 py-16" role="status">
      <div className="relative h-44 w-36 overflow-hidden rounded-2xl border border-line bg-raised p-5">
        <div className="flex flex-col gap-2.5">
          {[85, 60, 75, 40, 70, 55, 80, 50].map((width, i) => (
            <span key={i} className="h-1.5 rounded-full bg-line" style={{ width: `${width}%` }} />
          ))}
        </div>
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-0 h-12 bg-linear-to-b from-transparent via-accent/25 to-transparent"
          animate={{ top: ['-20%', '100%'] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      <p className="text-[15px] text-muted">{label}</p>
    </div>
  )
}

const MAX_BYTES = 5 * 1024 * 1024

function fileProblem(file: File): string | null {
  if (!/\.(pdf|docx)$/i.test(file.name)) return 'Please choose a PDF or DOCX file.'
  if (file.size > MAX_BYTES) return 'That file is over 5 MB. Please upload a smaller one.'
  return null
}

/** Drag a resume in or click to pick one. Checks type and size before anything is uploaded. */
export function Dropzone({ onFile, onProblem }: { onFile: (file: File) => void; onProblem: (message: string) => void }) {
  const [dragging, setDragging] = useState(false)

  function take(file: File | undefined) {
    if (!file) return
    const problem = fileProblem(file)
    if (problem) onProblem(problem)
    else onFile(file)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    take(event.dataTransfer.files[0])
  }

  return (
    <motion.label
      animate={{ scale: dragging ? 1.015 : 1 }}
      transition={{ duration: 0.2, ease: EASE }}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`grid-paper flex cursor-pointer flex-col items-center gap-4 rounded-[26px] border-2 border-dashed px-6 py-14 text-center transition-colors ${dragging ? 'border-accent bg-soft' : 'border-line hover:border-muted'}`}
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-fg text-bg">
        <FileUp size={22} />
      </span>
      <span className="text-[17px] font-medium">Drop your resume here, or click to choose</span>
      <span className="text-sm text-muted">PDF or DOCX, up to 5 MB</span>
      <input type="file" accept=".pdf,.docx" className="sr-only" onChange={(e) => take(e.target.files?.[0])} />
    </motion.label>
  )
}

/** A row in a "use a saved one" list. */
export function SavedRow({ title, detail, onPick }: { title: string; detail: ReactNode; onPick: () => void }) {
  return (
    <button type="button" onClick={onPick} className="group flex w-full items-center justify-between gap-4 border-b border-line py-4 text-left">
      <span className="min-w-0">
        <span className="block truncate font-medium">{title}</span>
        <span className="block truncate text-sm text-muted">{detail}</span>
      </span>
      <span className="shrink-0 text-sm font-medium text-muted transition-colors group-hover:text-fg">Use this</span>
    </button>
  )
}
