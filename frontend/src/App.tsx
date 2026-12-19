import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { GuestOnly, RequireAuth } from './auth/guards'
import { jumpToTop, scrollToSection, useSmoothScroll } from './components/smoothScroll'
import Landing from './landing/Landing'
import NotFound from './NotFound'

// Everything except the landing page is loaded only when it's first opened.
const AppLayout = lazy(() => import('./app/layout/AppLayout'))
const Admin = lazy(() => import('./admin/Admin'))
const Dashboard = lazy(() => import('./app/dashboard/Dashboard'))
const History = lazy(() => import('./app/history/History'))
const Library = lazy(() => import('./app/library/Library'))
const Profile = lazy(() => import('./app/account/Profile'))
const Settings = lazy(() => import('./app/account/Settings'))
const SetupWizard = lazy(() => import('./setup/SetupWizard'))
const InterviewReady = lazy(() => import('./setup/InterviewReady'))
const InterviewRoom = lazy(() => import('./interview/InterviewRoom'))
const ReportPage = lazy(() => import('./report/ReportPage'))
const SignIn = lazy(() => import('./auth/SignIn'))
const SignUp = lazy(() => import('./auth/SignUp'))
const ForgotPassword = lazy(() => import('./auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./auth/ResetPassword'))
const Terms = lazy(() => import('./legal/Terms'))
const Privacy = lazy(() => import('./legal/Privacy'))
const Cookies = lazy(() => import('./legal/Cookies'))

/** Smooth scrolling everywhere. New pages open at the top, except links to a section like /#how. */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useSmoothScroll()
  useEffect(() => {
    if (hash) scrollToSection(hash)
    else jumpToTop()
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <Suspense fallback={null}>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<GuestOnly />}>
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        <Route element={<RequireAuth />}>
          {/* Full screen, outside the app layout, so nothing distracts during the interview. */}
          <Route path="/admin/*" element={<Admin />} />
          <Route path="/interview/:interviewId" element={<InterviewRoom />} />
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="history" element={<History />} />
            <Route path="library" element={<Library />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="interviews/new" element={<SetupWizard />} />
            <Route path="interviews/:interviewId" element={<InterviewReady />} />
            <Route path="interviews/:interviewId/report" element={<ReportPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
