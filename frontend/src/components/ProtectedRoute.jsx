import { Navigate } from 'react-router-dom'

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token')  // Checks if a login token exists in browser storage.
  if (!token) return <Navigate to="/login" />   // User is not authenticated if token does not exist
  return children
}