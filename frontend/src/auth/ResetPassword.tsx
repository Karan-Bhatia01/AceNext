import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FormMessage } from '../components/FormMessage'
import { input, label, primaryButton } from '../components/styles'
import { supabase } from '../lib/supabase'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './context'
import { MIN_PASSWORD_LENGTH } from './validation'

/** Opened from the reset email. Supabase signs the user in from the link, then they pick a new password. */
export default function ResetPassword() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(error.message)
    else navigate('/app', { replace: true })
  }

  if (loading) return null

  if (!session) {
    return (
      <AuthLayout title="This link has expired" subtitle="Reset links work once and only for a short time.">
        <Link to="/forgot-password" className={`${primaryButton} w-full`}>Send a new link</Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Choose a new password" subtitle={`For ${session.user.email}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label htmlFor="password" className={label}>New password</label>
          <input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </div>
        <FormMessage error={error} />
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </AuthLayout>
  )
}
