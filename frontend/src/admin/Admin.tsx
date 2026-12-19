import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Building2,
  ChartColumn,
  History,
  Mail,
  Megaphone,
  Users,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { useData } from './shared'
import { Companies, Questions, Announcements } from './Content'
import { Analytics, People, Issues, Audit } from './Operations'
import Campaigns from './Campaigns'
import './admin.css'

const pages = [
  { to: '', label: 'Overview', icon: ChartColumn, component: Analytics },
  { to: 'companies', label: 'Companies', icon: Building2, component: Companies },
  { to: 'questions', label: 'Questions', icon: BookOpen, component: Questions },
  { to: 'users', label: 'Users', icon: Users, component: People },
  { to: 'issues', label: 'Issues', icon: Activity, component: Issues },
  { to: 'announcements', label: 'Announcements', icon: Megaphone, component: Announcements },
  { to: 'campaigns', label: 'Email campaigns', icon: Mail, component: Campaigns },
  { to: 'audit', label: 'Audit log', icon: History, component: Audit },
]
export default function Admin() {
  const gate = useData<{ admin: boolean }>('/admin/access')
  if (!gate.data?.admin)
    return (
      <div className="p-12 space-y-5">
        {gate.state}
        <Link className="text-accent" to="/app">
          Back to dashboard
        </Link>
      </div>
    )
  return (
    <div className="admin min-h-screen bg-panel lg:flex">
      <aside className="lg:w-60 shrink-0 border-b lg:border-r border-line bg-bg p-5 lg:h-screen lg:sticky lg:top-0 lg:overflow-auto">
        <div className="flex items-center justify-between gap-3">
          <Logo to="/app" />
          <span className="text-xs text-accent bg-soft rounded-full px-2 py-1">Admin</span>
        </div>
        <nav className="flex lg:flex-col overflow-x-auto gap-1 mt-6 pb-2" aria-label="Administration">
          {pages.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              end
              to={'/admin' + (to ? '/' + to : '')}
              className={({ isActive }) =>
                'flex items-center gap-3 whitespace-nowrap px-3 py-2.5 rounded-xl ' +
                (isActive ? 'bg-soft text-accent font-semibold' : 'text-muted hover:bg-panel')
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>
        <Link className="flex gap-2 items-center text-muted mt-4" to="/app">
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>
      </aside>
      <main className="flex-1 min-w-0 max-w-7xl mx-auto space-y-5 p-5 lg:p-10">
        <Routes>
          {pages.map(({ to, label, component: Page }) => (
            <Route
              key={to}
              path={to || '/'}
              element={
                <>
                  <h1 className="text-3xl font-bold tracking-tight">{label}</h1>
                  <Page />
                </>
              }
            />
          ))}
          <Route path="*" element={<Navigate replace to="/admin" />} />
        </Routes>
      </main>
    </div>
  )
}
