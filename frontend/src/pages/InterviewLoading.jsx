import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'

const API = 'http://localhost:8000'
const mono = { fontFamily: 'JetBrains Mono, monospace' }

const STATUS_MESSAGES = [
  'ANALYZING_TRANSCRIPT...',
  'CROSS_REFERENCING_EMOTION_DATA...',
  'COMPUTING_SCORES...',
  'FINALIZING_REPORT...',
]

export default function InterviewLoading() {
  const navigate = useNavigate()
  const location = useLocation()
  const token = localStorage.getItem('token')
  const sessionId = location.state?.sessionId

  const [statusIndex, setStatusIndex] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!sessionId) {
      navigate('/interview')
      return
    }

    const cycle = setInterval(() => {
      setStatusIndex(i => (i + 1) % STATUS_MESSAGES.length)
    }, 1800)

    runEvaluation()

    return () => clearInterval(cycle)
  }, [])

  const runEvaluation = async () => {
    try {
      const form = new FormData()
      form.append('session_id', sessionId)
      const res = await axios.post(`${API}/interview/evaluate`, form, {
        headers: { Authorization: `Bearer ${token}` }
      })
      navigate('/interview/report', { state: { report: res.data.report, sessionId } })
    } catch (err) {
      console.error(err)
      setError('Evaluation failed. Your responses were saved — you can retry generating the report.')
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0a0a0a', color: '#f0f0f0',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', textAlign: 'center', padding: '2rem',
    }}>
      {!error ? (
        <>
          <div style={{
            width: '48px', height: '48px', border: '2px solid #2a2a2a',
            borderTop: '2px solid #f0f0f0', borderRadius: '50%',
            animation: 'spin 0.9s linear infinite', marginBottom: '2rem',
          }} />
          <p style={{ ...mono, fontSize: '0.8rem', color: '#9c9999', letterSpacing: '0.15em' }}>
            {STATUS_MESSAGES[statusIndex]}
          </p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </>
      ) : (
        <>
          <p style={{
            ...mono, fontSize: '0.85rem', color: '#ef4444', marginBottom: '1.5rem',
            padding: '0.75rem 1rem', border: '1px solid #ef444433', background: '#ef444411',
            maxWidth: '420px',
          }}>
            ✗ {error}
          </p>
          <button
            onClick={() => { setError(''); runEvaluation() }}
            style={{
              background: '#f0f0f0', color: '#0a0a0a', border: 'none',
              padding: '0.85rem 2rem', ...mono, fontSize: '0.8rem',
              letterSpacing: '0.1em', fontWeight: 700, cursor: 'pointer',
            }}
          >
            [ RETRY ]
          </button>
        </>
      )}
    </div>
  )
}