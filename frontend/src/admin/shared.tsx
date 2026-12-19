import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from '../lib/api'

/** Loads a path and reloads on demand. `state` is a ready-made loading/error/empty line. */
export function useData<T>(path: string | null) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>()
  const key = `${path}#${version}`

  useEffect(() => {
    if (!path) return
    let active = true
    api<T>(path)
      .then((data) => active && setResult({ key, data }))
      .catch((e) => active && setResult({ key, error: errorMessage(e) }))
    return () => {
      active = false
    }
  }, [path, key])

  const current = result?.key === key ? result : undefined
  // Keep showing the last data while a new page or search loads, so lists don't flash empty.
  const data = current ? current.data : result?.data
  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const loading = !!path && !current
  const error = current?.error ?? ''
  const state = error ? (
    <div role="alert" className="text-danger">
      {error}{' '}
      <button type="button" className="underline" onClick={reload}>
        Retry
      </button>
    </div>
  ) : loading && data === undefined ? (
    <p role="status" className="text-muted">
      Loading…
    </p>
  ) : null
  return { data, loading, error, state, reload }
}

/** One action at a time with an inline result line. Used on the member dashboard. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  async function run(task: () => Promise<unknown>, success = '') {
    if (busy) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await task()
      setMessage(success)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return {
    busy,
    run,
    info: (
      <div aria-live="polite" className="text-[13px] text-muted empty:hidden">
        {error ? (
          <p role="alert" className="text-danger">
            {error}
          </p>
        ) : (
          message
        )}
      </div>
    ),
  }
}

export const send = <T,>(path: string, body?: unknown, method = 'POST') =>
  api<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) })
