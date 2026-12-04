import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { FormMessage } from '../components/FormMessage'
import { input, label, primaryButton } from '../components/styles'
import { supabase } from '../lib/supabase'
import { AuthLayout } from './AuthLayout'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    // On success the session changes and GuestOnly sends the user on. Nothing else to do here.
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setError(error.message)
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue practising.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="password" className={label}>Password</label>
            <Link to="/forgot-password" className="text-sm text-muted hover:text-fg">Forgot password?</Link>
          </div>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </div>
        <FormMessage error={error} />
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        New to AceNext? <Link to="/signup" className="font-medium text-fg hover:underline">Create an account</Link>
      </p>
    </AuthLayout>
  )
}
