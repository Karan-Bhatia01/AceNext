import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FormMessage } from '../../components/FormMessage'
import { SectionBlock } from '../../components/SectionBlock'
import { dangerButton, input, label, primaryButton, secondaryButton } from '../../components/styles'
import { api, errorMessage, type Profile as ProfileData } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { useAppContext } from '../layout/appContext'
import { PageHeader } from '../layout/PageHeader'

const DELETE_WORD = 'delete'

export default function Profile() {
  const { profile, setProfile } = useAppContext()
  const navigate = useNavigate()
  const [name, setName] = useState(profile.full_name ?? '')
  const [nameMessage, setNameMessage] = useState({ error: '', success: '' })
  const [dataError, setDataError] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState<'name' | 'export' | 'delete' | null>(null)

  async function saveName(event: FormEvent) {
    event.preventDefault()
    setBusy('name')
    try {
      const updated = await api<ProfileData>('/me', { method: 'PATCH', body: JSON.stringify({ full_name: name.trim() }) })
      setProfile(updated)
      setNameMessage({ error: '', success: 'Saved.' })
    } catch (err) {
      setNameMessage({ error: errorMessage(err), success: '' })
    }
    setBusy(null)
  }

  async function exportData() {
    setBusy('export')
    setDataError('')
    try {
      const data = await api<object>('/me/export')
      const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'acenext-my-data.json'
      link.click()
      URL.revokeObjectURL(link.href)
    } catch (err) {
      setDataError(errorMessage(err))
    }
    setBusy(null)
  }

  async function deleteAccount() {
    setBusy('delete')
    setDataError('')
    try {
      await api('/me', { method: 'DELETE' })
      await supabase.auth.signOut()
      navigate('/', { replace: true })
    } catch (err) {
      setDataError(errorMessage(err))
      setBusy(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Profile" subtitle="Your details and your data." />

      <SectionBlock title="Personal details" description="Your name is used by the interviewer and in your reports.">
        <form onSubmit={saveName} className="flex max-w-md flex-col gap-4">
          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </div>
          <div>
            <p className={label}>Email</p>
            <p className="text-[15px] text-muted">{profile.email}</p>
          </div>
          <FormMessage {...nameMessage} />
          <button type="submit" disabled={busy !== null || !name.trim() || name.trim() === profile.full_name} className={`${primaryButton} self-start`}>
            {busy === 'name' ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </SectionBlock>

      <SectionBlock title="Your data" description="Download everything we store about you: your profile, resumes and job descriptions.">
        <button type="button" onClick={exportData} disabled={busy !== null} className={secondaryButton}>
          {busy === 'export' ? 'Preparing…' : 'Download my data'}
        </button>
      </SectionBlock>

      <SectionBlock title="Delete account" description="Permanently removes your account, resumes, job descriptions and files. This can't be undone.">
        <div className="flex max-w-md flex-col gap-4">
          <div>
            <label htmlFor="confirm-delete" className={label}>Type "{DELETE_WORD}" to confirm</label>
            <input id="confirm-delete" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className={input} autoComplete="off" />
          </div>
          <FormMessage error={dataError} />
          <button type="button" onClick={deleteAccount} disabled={busy !== null || confirmText !== DELETE_WORD} className={`${dangerButton} self-start`}>
            {busy === 'delete' ? 'Deleting…' : 'Delete my account'}
          </button>
        </div>
      </SectionBlock>
    </div>
  )
}
