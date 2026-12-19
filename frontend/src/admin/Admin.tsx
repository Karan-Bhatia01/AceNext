import { Activity, ArrowLeft, BookOpen, Building2, ChartColumn, History, Mail, Megaphone, ShieldAlert, Users } from 'lucide-react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Logo } from '../components/Logo'
import Campaigns from './Campaigns'
import { Announcements, Companies, Questions } from './Content'
import { FeedbackProvider } from './FeedbackProvider'
import { Audit, Issues, Overview, People } from './Operations'
import { useData } from './shared'
import { Empty, Skeleton } from './ui'

const pages = [
  { to: '', label: 'Overview', icon: ChartColumn, text: 'How AceNext is doing, and whether everything is working.', component: Overview },
  { to: 'questions', label: 'Questions', icon: BookOpen, text: 'Daily practice questions members see on their dashboard.', component: Questions },
  { to: 'companies', label: 'Companies', icon: Building2, text: 'The companies practice questions are grouped under.', component: Companies },
  { to: 'users', label: 'Users', icon: Users, text: 'Everyone who has signed up. Suspend accounts or look up their interviews.', component: People },
  { to: 'issues', label: 'Issues', icon: Activity, text: 'Errors the app recorded, and feedback members sent.', component: Issues },
  { to: 'announcements', label: 'Announcements', icon: Megaphone, text: 'Short messages shown at the top of every dashboard.', component: Announcements },
  { to: 'campaigns', label: 'Email campaigns', icon: Mail, text: 'Email subscribed members.', component: Campaigns },
  { to: 'audit', label: 'Audit log', icon: History, text: 'Every change an admin has made.', component: Audit },
]

export default function Admin() {
  const gate = useData<{ admin: boolean }>('/admin/access')

  if (!gate.data?.admin) {
    return (
      <div className="mx-auto max-w-md px-6 py-20">
        {gate.loading ? (
          <Skeleton rows={2} />
        ) : (
          <Empty
            icon={ShieldAlert}
            title="Admins only"
            text={gate.error || "Your account doesn't have admin access."}
            action={
              <Link className="text-sm font-medium text-accent" to="/app">
                Back to dashboard
              </Link>
            }
          />
        )}
      </div>
    )
  }

  return (
    <FeedbackProvider>
      <div className="min-h-screen bg-panel text-sm lg:flex [overflow-wrap:anywhere]">
        <aside className="shrink-0 border-b border-line bg-bg p-4 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:overflow-auto lg:border-r lg:border-b-0 lg:p-5">
          <div className="flex items-center justify-between gap-3 px-1">
            <Logo to="/app" />
            <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">Admin</span>
          </div>
          <nav className="mt-5 flex gap-1 overflow-x-auto pb-1 lg:mt-8 lg:flex-col lg:pb-0" aria-label="Administration">
            {pages.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                end
                to={'/admin' + (to ? '/' + to : '')}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 whitespace-nowrap transition ${isActive ? 'bg-panel font-medium text-fg ring-1 ring-line' : 'text-muted hover:bg-panel hover:text-fg'}`
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </nav>
          <Link className="mt-6 hidden items-center gap-2 px-3 text-muted transition hover:text-fg lg:flex" to="/app">
            <ArrowLeft size={15} />
            Back to dashboard
          </Link>
        </aside>

        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">
          <Routes>
            {pages.map(({ to, label, text, component: Page }) => (
              <Route
                key={to}
                path={to || '/'}
                element={
                  <>
                    <header className="mb-6">
                      <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.03em]">{label}</h1>
                      <p className="mt-1 text-muted">{text}</p>
                    </header>
                    <div className="flex flex-col gap-5">
                      <Page />
                    </div>
                  </>
                }
              />
            ))}
            <Route path="*" element={<Navigate replace to="/admin" />} />
          </Routes>
        </main>
      </div>
    </FeedbackProvider>
  )
}
