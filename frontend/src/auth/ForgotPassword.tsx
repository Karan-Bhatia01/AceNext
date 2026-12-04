import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { FormMessage } from '../components/FormMessage'
import { input, label, primaryButton } from '../components/styles'
import { supabase } from '../lib/supabase'
import { AuthLayout } from './AuthLayout'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setBusy(false)
    if (error) setError(error.message)
    else setSent(true)
  }

  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link to choose a new one.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <FormMessage error={error} success={sent ? 'If an account uses that email, a reset link is on its way.' : ''} />
        <button type="submit" disabled={busy || sent} className={`${primaryButton} w-full`}>
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        <Link to="/signin" className="font-medium text-fg hover:underline">Back to sign in</Link>
      </p>
    </AuthLayout>
  )
}
