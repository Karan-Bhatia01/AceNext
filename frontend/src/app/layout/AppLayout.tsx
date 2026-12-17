import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../../auth/context'
import { Logo } from '../../components/Logo'
import { secondaryButton } from '../../components/styles'
import { ApiError, type Profile } from '../../lib/api'
import { loadProfile, type AppContext } from './appContext'
import { SidePanel } from './SidePanel'
import { TermsGate } from './TermsGate'

export default function AppLayout() {
  const { session } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!session) return
    loadProfile(session)
      .then(setProfile)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load your account.'))
  }, [session, attempt])

  function retry() {
    setError('')
    setAttempt((n) => n + 1)
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="max-w-sm text-muted">{error}</p>
        <button type="button" onClick={retry} className={secondaryButton}>Try again</button>
      </div>
    )
  }
  if (!profile) return <div className="min-h-screen" aria-busy="true" />
  if (!profile.terms_accepted_at) return <TermsGate onAccepted={setProfile} />

  const context: AppContext = { profile, setProfile }

  return (
    <div className="min-h-screen bg-panel lg:flex lg:gap-3 lg:p-3">
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-3 lg:block lg:h-[calc(100vh-1.5rem)]">
        <SidePanel profile={profile} />
      </aside>

      <header className="flex items-center justify-between border-b border-line px-5 py-4 lg:hidden">
        <Logo to="/app" />
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className="flex size-10 items-center justify-center rounded-full border border-line">
          <Menu size={18} />
        </button>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              className="absolute inset-y-0 left-0 w-80 max-w-[85vw] border-r border-line bg-panel"
            >
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="absolute top-5 right-4 flex size-9 items-center justify-center rounded-full border border-line">
                <X size={16} />
              </button>
              <SidePanel profile={profile} onNavigate={() => setMenuOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="min-w-0 flex-1 bg-bg lg:rounded-[22px] lg:border lg:border-line">
        <Outlet context={context} />
      </main>
    </div>
  )
}
