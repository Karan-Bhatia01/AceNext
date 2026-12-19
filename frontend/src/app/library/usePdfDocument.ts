import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist'
import { useEffect, useState } from 'react'

/** Opens a PDF from a URL with PDF.js. The library is only downloaded when a preview opens. */
export function usePdfDocument(url: string | null) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!url) return
    let cancelled = false
    let task: PDFDocumentLoadingTask | null = null

    async function open(source: string) {
      const pdfjs = await import('pdfjs-dist')
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      if (cancelled) return
      task = pdfjs.getDocument({ url: source })
      const opened = await task.promise
      if (!cancelled) setDoc(opened)
    }

    open(url).catch(() => {
      if (!cancelled) setError("This PDF couldn't be shown. You can still save it.")
    })
    return () => {
      cancelled = true
      task?.destroy()
    }
  }, [url])

  return { doc, error }
}
