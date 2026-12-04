import { motion } from 'framer-motion'
import { FolderOpen, History, LayoutDashboard, LogOut, Mic, Settings, UserRound } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { Logo } from '../../components/Logo'
import { ThemeToggle } from '../../components/ThemeToggle'
import type { Profile } from '../../lib/api'
import { supabase } from '../../lib/supabase'

const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/interviews/new', label: 'New interview', icon: Mic, end: false },
  { to: '/app/history', label: 'History', icon: History, end: false },
  { to: '/app/library', label: 'Library', icon: FolderOpen, end: false },
  { to: '/app/profile', label: 'Profile', icon: UserRound, end: false },
  { to: '/app/settings', label: 'Settings', icon: Settings, end: false },
]

export function SidePanel({ profile, onNavigate }: { profile: Profile; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-8 p-5">
      <div className="px-2 pt-1">
        <Logo to="/app" />
      </div>

      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} className="relative rounded-xl">
            {({ isActive }) => (
              <span className={`relative flex items-center gap-3 px-3 py-2.5 text-[15px] transition-colors ${isActive ? 'text-fg' : 'text-muted hover:text-fg'}`}>
                {isActive && (
                  <motion.span
                    layoutId="active-nav"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl border border-line bg-raised shadow-sm"
                  />
                )}
                <Icon size={18} className="relative" />
                <span className="relative font-medium">{label}</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-5">
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 text-[13px] text-muted">
          <Link to="/terms" className="hover:text-fg">Terms</Link>
          <Link to="/privacy" className="hover:text-fg">Privacy</Link>
          <Link to="/cookies" className="hover:text-fg">Cookies</Link>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-raised p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fg text-sm font-semibold text-bg">
            {(profile.full_name || profile.email).charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{profile.full_name || 'Your account'}</p>
            <p className="truncate text-xs text-muted">{profile.email}</p>
          </div>
          <ThemeToggle />
        </div>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] text-muted transition-colors hover:text-fg"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </div>
  )
}
