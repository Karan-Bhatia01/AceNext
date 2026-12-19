import { useEffect, useState } from 'react'
import { api, errorMessage } from '../lib/api'

export type User = {
  id: string
  email: string
  full_name: string | null
  created_at: string
  is_admin: boolean
  suspended: boolean
  interviews: number
  subscribed: boolean
}
export type Notice = { id: string; message: string; created_at: string }
export const date = (s: string) => new Date(s).toLocaleString()
export function useData<T>(path: string) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ path: string; version: number; data?: T; error?: string }>()
  useEffect(() => {
    let active = true
    api<T>(path)
      .then((data) => {
        if (active) setResult({ path, version, data })
      })
      .catch((e) => {
        if (active) setResult({ path, version, error: errorMessage(e) })
      })
    return () => {
      active = false
    }
  }, [path, version])
  const current = result?.path === path && result.version === version ? result : undefined
  const reload = () => setVersion((v) => v + 1)
  const state = current?.error ? (
    <div role="alert">
      {current.error} <button onClick={reload}>Retry</button>
    </div>
  ) : !current ? (
    <p role="status">Loading…</p>
  ) : Array.isArray(current.data) && !current.data.length ? (
    <p className="text-muted">No results.</p>
  ) : null
  return { data: current?.data, state, reload }
}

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
      <div aria-live="polite">
        {busy ? (
          'Working…'
        ) : error ? (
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
  api<T>(path, { method, body: JSON.stringify(body) })
