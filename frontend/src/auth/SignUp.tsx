import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { FormMessage } from '../components/FormMessage'
import { input, label, primaryButton } from '../components/styles'
import { supabase } from '../lib/supabase'
import { AuthLayout } from './AuthLayout'
import { MIN_PASSWORD_LENGTH, validateSignUp } from './validation'

export default function SignUp() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setNotice('')
    const problem = validateSignUp({ name, email, password, acceptedTerms })
    setError(problem ?? '')
    if (problem) return

    setBusy(true)
    // The name and terms acceptance ride along with the account and are saved to our
    // database on the first visit to the app (see app/useProfile.ts).
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name.trim(), accepted_terms: true } },
    })
    setBusy(false)

    if (error) setError(error.message)
    else if (!data.session) setNotice('Check your email to confirm your account, then sign in.')
  }

  return (
    <AuthLayout title="Create your account" subtitle="Your first practice interview is a few minutes away.">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div>
          <label htmlFor="name" className={label}>Full name</label>
          <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="password" className={label}>Password</label>
          <input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} aria-describedby="password-hint" />
          <p id="password-hint" className="mt-2 text-sm text-muted">At least {MIN_PASSWORD_LENGTH} characters.</p>
        </div>
        <label className="flex items-start gap-3 text-sm text-muted">
          <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 size-4 accent-(--accent)" />
          <span>
            I agree to the <Link to="/terms" className="text-fg underline">Terms</Link> and{' '}
            <Link to="/privacy" className="text-fg underline">Privacy Policy</Link>.
          </span>
        </label>
        <FormMessage error={error} success={notice} />
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account? <Link to="/signin" className="font-medium text-fg hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  )
}
