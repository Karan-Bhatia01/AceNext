import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout } from '../../auth/AuthLayout'
import { FormMessage } from '../../components/FormMessage'
import { primaryButton } from '../../components/styles'
import { api, errorMessage, type Profile } from '../../lib/api'

/** Shown to a signed-in user who hasn't accepted the terms yet. */
export function TermsGate({ onAccepted }: { onAccepted: (profile: Profile) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function accept() {
    setBusy(true)
    try {
      onAccepted(await api<Profile>('/me/accept-terms', { method: 'POST' }))
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="One last step" subtitle="Please review and accept our terms to use AceNext.">
      <p className="text-[15px] leading-relaxed text-muted">
        Read the <Link to="/terms" className="text-fg underline">Terms</Link> and the{' '}
        <Link to="/privacy" className="text-fg underline">Privacy Policy</Link>. They explain what we do with your
        resume, answers and transcripts.
      </p>
      <div className="mt-6 flex flex-col gap-4">
        <FormMessage error={error} />
        <button type="button" onClick={accept} disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? 'Saving…' : 'I agree'}
        </button>
      </div>
    </AuthLayout>
  )
}
