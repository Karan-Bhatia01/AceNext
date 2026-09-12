import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Sidebar from '../components/Sidebar'

const API = 'http://localhost:8000'
const mono = { fontFamily: 'JetBrains Mono, monospace' }

export default function InterviewInstructions() {
  const navigate = useNavigate()
  const token = localStorage.getItem('token')
  const [active, setActive] = useState('INTERVIEW MODE')
  const [loading, setLoading] = useState(true)
  const [eligible, setEligible] = useState(false)
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    if (!token) { navigate('/login'); return }
    checkEligibility()
  }, [])

  const checkEligibility = async () => {
    try {
      const res = await axios.get(`${API}/session/all`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const completed = res.data.sessions.find(s => s.status === 'COMPLETED')
      if (completed) {
        setEligible(true)
        setSession(completed)
      } else {
        setEligible(false)
        setError('Please fill in your resume, JD, and target parameters on the dashboard before starting an interview.')
      }
    } catch {
      navigate('/login')
    } finally {
      setLoading(false)
    }
  }

  const startInterview = async () => {
    if (!eligible) return
    setStarting(true)
    try {
      const res = await axios.post(`${API}/interview/generate-questions`, {
      session_id: session._id,
      role: session.role,
      company: session.company,
      experience: session.experience,
      skills: session.skills,
      jd: session.jd_text,
      resume: session.resume_text || 'NA'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })

      const questions = res.data.questions
      if (!questions || !questions.length) {
        setError('No questions were generated. Please try again.')
        return
      }

      navigate('/interview/session', {
        state: { sessionId: session._id, questions }
      })
    } catch (err) {
      setError('Failed to generate questions. Please try again.')
    } finally {
      setStarting(false)
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0a0a0a', color: '#f0f0f0' }}>
      <Sidebar active={active} setActive={setActive} />

      <main style={{ flex: 1, padding: '2.5rem 3rem', maxWidth: '700px' }}>
        <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '0.5rem' }}>
          MODULE // INTERVIEW_MODE
        </p>
        <h1 style={{
          fontFamily: 'Space Grotesk, sans-serif',
          fontSize: 'clamp(1.8rem, 4vw, 2.5rem)',
          fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '2rem',
        }}>
          Interview Simulation
        </h1>

        {loading && (
          <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999' }}>CHECKING_ELIGIBILITY...</p>
        )}

        {!loading && (
          <>
            <div style={{ border: '1px solid #9c9999', padding: '2rem', marginBottom: '1.5rem' }}>
              <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '1rem' }}>
                INSTRUCTIONS
              </p>
              <ul style={{ color: '#9c9999', fontSize: '0.95rem', lineHeight: 1.9, paddingLeft: '1.2rem' }}>
                <li>You will be asked 5 questions based on your resume, JD, and target role.</li>
                <li>Questions mix technical and behavioral topics.</li>
                <li>Answer clearly and at a normal pace.</li>
                <li>You can review your performance report after completion.</li>
              </ul>
            </div>

            {error && (
              <p style={{
                ...mono, fontSize: '0.8rem', color: '#ef4444',
                marginBottom: '1.5rem', padding: '0.75rem 1rem',
                border: '1px solid #ef444433', background: '#ef444411',
              }}>
                ✗ {error}
              </p>
            )}

            <button
              onClick={startInterview}
              disabled={!eligible || starting}
              style={{
                background: eligible ? '#f0f0f0' : '#1a1a1a',
                color: eligible ? '#0a0a0a' : '#9c9999',
                border: 'none', padding: '0.85rem 2rem',
                ...mono, fontSize: '0.8rem', letterSpacing: '0.1em',
                fontWeight: 700, cursor: eligible ? 'pointer' : 'not-allowed',
                opacity: starting ? 0.6 : 1,
              }}
            >
              {starting ? 'GENERATING_QUESTIONS...' : '[ START_INTERVIEW ]'}
            </button>
          </>
        )}
      </main>
    </div>
  )
}