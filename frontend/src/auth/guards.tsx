import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './context'

/** Only signed-in users get through. Others go to sign in, then come back. */
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return null
  if (!session) return <Navigate to="/signin" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/**
 * Sign-in and sign-up pages. Once a session exists (already signed in, or just signed in),
 * go to the page the user originally asked for, or the app's home.
 */
export function GuestOnly() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return null
  if (session) return <Navigate to={location.state?.from ?? '/app'} replace />
  return <Outlet />
}
