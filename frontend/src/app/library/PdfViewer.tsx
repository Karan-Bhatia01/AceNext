import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { useEffect, useRef, useState } from 'react'

const PADDING = 48 // grey space around the page, in px

export type FitScales = { width: number; page: number }

/** Draws one page onto a canvas, sharp on high-density screens, and redraws when zoom changes. */
function PdfPage({ doc, number, scale }: { doc: PDFDocumentProxy; number: number; scale: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)

  useEffect(() => {
    let task: RenderTask | null = null
    let cancelled = false

    doc.getPage(number).then((page) => {
      const canvas = canvasRef.current
      if (cancelled || !canvas) return
      const viewport = page.getViewport({ scale })
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.floor(viewport.width * ratio)
      canvas.height = Math.floor(viewport.height * ratio)
      setSize({ width: viewport.width, height: viewport.height })
      task = page.render({ canvas, viewport: page.getViewport({ scale: scale * ratio }) })
      task.promise.catch(() => undefined) // cancelled renders reject; that's expected
    })

    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [doc, number, scale])

  return (
    <canvas
      ref={canvasRef}
      data-page={number}
      style={size ?? undefined}
      className="block bg-white shadow-[0_10px_40px_-12px_rgb(0_0_0/0.35)] ring-1 ring-black/5"
    />
  )
}

type PagesProps = {
  doc: PDFDocumentProxy
  scale: number
  onFit: (scales: FitScales) => void
  onPageChange: (page: number) => void
}

/** All pages stacked on the grey canvas. Reports the zoom levels that fit the width or the page. */
export function PdfPages({ doc, scale, onFit, onPageChange }: PagesProps) {
  const scroller = useRef<HTMLDivElement>(null)
  const pages = Array.from({ length: doc.numPages }, (_, i) => i + 1)

  // Work out "fit width" and "fit page" from the first page's size and the space available.
  useEffect(() => {
    const element = scroller.current
    if (!element) return
    let cancelled = false
    let observer: ResizeObserver | null = null

    doc.getPage(1).then((page) => {
      if (cancelled) return
      const { width, height } = page.getViewport({ scale: 1 })
      const measure = () => {
        const fitWidth = (element.clientWidth - PADDING * 2) / width
        const fitPage = Math.min(fitWidth, (element.clientHeight - PADDING * 2) / height)
        onFit({ width: fitWidth, page: fitPage })
      }
      measure()
      observer = new ResizeObserver(measure)
      observer.observe(element)
    })

    return () => {
      cancelled = true
      observer?.disconnect()
    }
  }, [doc, onFit])

  // The page counter follows whichever page fills most of the view.
  useEffect(() => {
    const element = scroller.current
    if (!element) return
    const visible = new Map<number, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(Number((entry.target as HTMLElement).dataset.page), entry.intersectionRatio)
        const [best] = [...visible.entries()].sort((a, b) => b[1] - a[1])
        if (best) onPageChange(best[0])
      },
      { root: element, threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    element.querySelectorAll('canvas[data-page]').forEach((canvas) => observer.observe(canvas))
    return () => observer.disconnect()
  }, [doc, onPageChange])

  return (
    <div ref={scroller} data-lenis-prevent className="h-full overflow-auto">
      <div className="flex min-w-max flex-col items-center gap-6" style={{ padding: PADDING }}>
        {pages.map((number) => (
          <PdfPage key={number} doc={doc} number={number} scale={scale} />
        ))}
      </div>
    </div>
  )
}
