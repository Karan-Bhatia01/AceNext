import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import ModuleGrid from './components/ModuleGrid'
import AuditTrail from './components/AuditTrail'
import Footer from './components/Footer'
import Login from './pages/Login'
import Signup from './pages/Signup.jsx'
import Dashboard from './pages/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'
import InterviewInstructions from './pages/InterviewInstructions'
import InterviewSession from './pages/InterviewSession'
import InterviewLoading from './pages/InterviewLoading'
import InterviewReport from './pages/InterviewReport'

function Home() {
  return (
    <>
      <Navbar />
      <Hero />
      <ModuleGrid />
      <AuditTrail />
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter> 
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/interview" element={
        <ProtectedRoute>
          <InterviewInstructions />
        </ProtectedRoute>
        } />
        <Route path="/interview/session" element={<ProtectedRoute><InterviewSession/></ProtectedRoute>} />
        <Route path="/interview/loading" element={<ProtectedRoute><InterviewLoading/></ProtectedRoute>} />
        <Route path="/interview/report" element={<ProtectedRoute><InterviewReport/></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  )
}