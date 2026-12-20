import { Download, ExternalLink, Minus, Plus } from 'lucide-react'

export type FitMode = 'width' | 'page' | 'custom'

const iconButton =
  'flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-panel hover:text-fg disabled:opacity-40'

type Props = {
  page: number
  pages: number
  scale: number
  mode: FitMode
  onZoom: (step: number) => void
  onMode: (mode: 'width' | 'page') => void
  fileUrl: string
  fileName: string
}

/** Page counter, zoom, fit options, open in a new tab, and save. */
export function PdfToolbar({ page, pages, scale, mode, onZoom, onMode, fileUrl, fileName }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="hidden text-[13px] text-muted tabular-nums lg:inline">
        Page {page} of {pages}
      </span>

      <div className="flex items-center">
        <button type="button" onClick={() => onZoom(-0.1)} aria-label="Zoom out" className={iconButton}>
          <Minus size={15} />
        </button>
        <span className="w-12 text-center text-[13px] font-medium tabular-nums">{Math.round(scale * 100)}%</span>
        <button type="button" onClick={() => onZoom(0.1)} aria-label="Zoom in" className={iconButton}>
          <Plus size={15} />
        </button>
      </div>

      <div className="hidden rounded-full bg-panel p-0.5 sm:flex">
        {(['width', 'page'] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onMode(option)}
            aria-pressed={mode === option}
            className={`rounded-full px-3 py-1 text-[13px] transition-colors ${mode === option ? 'bg-bg font-medium text-fg shadow-sm' : 'text-muted hover:text-fg'}`}
          >
            {option === 'width' ? 'Fit width' : 'Fit page'}
          </button>
        ))}
      </div>

      <a href={fileUrl} target="_blank" rel="noreferrer" aria-label="Open in a new tab" className={iconButton}>
        <ExternalLink size={15} />
      </a>
      <a
        href={fileUrl}
        download={fileName}
        className="flex h-9 items-center gap-2 rounded-full bg-fg px-4 text-[13px] font-semibold text-bg transition hover:opacity-85"
      >
        <Download size={14} />
        Save PDF
      </a>
    </div>
  )
}
