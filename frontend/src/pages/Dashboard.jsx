import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Sidebar from '../components/Sidebar'

const API = 'http://localhost:8000'
const mono = { fontFamily: 'JetBrains Mono, monospace' }

export default function Dashboard() {
  const navigate = useNavigate()
  const token = localStorage.getItem('token')  
  const email = localStorage.getItem('email')
  const [active, setActive] = useState('USER DASHBOARD')  // State for SideBar elements 
  const [stats, setStats] = useState(null) // State for the inital user to show stats null on the dashboard 
  const [sessions, setSessions] = useState([]) // State for the sessions 
  const [loading, setLoading] = useState(true)
  const [jd, setJd] = useState('') // inital the state of JD is empty string when filled state changes the filled one
  const [target, setTarget] = useState({ role: '', company: '', experience: '', skills: '' }) // Same initally the users info is empty, the state changes when filled 
  const [submitting, setSubmitting] = useState(false)  // disables button + shows "SAVING..." while API call is in progress
  const [submitted, setSubmitted] = useState(false) //  shows "PARAMETERS_SAVED" for 3 seconds after success then resets
  const [targetError, setTargetError] = useState('')
  const [fileName, setFileName] = useState('') // Storing resume 
  const [resumeFile, setResumeFile] = useState(null) // storing resume docs

  useEffect(() => {
    if (!token) { navigate('/login'); return }
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      const res = await axios.get(`${API}/session/all`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setStats(res.data.stats)
      setSessions(res.data.sessions)
    } catch {
      navigate('/login')
    } finally {
      setLoading(false)
    }
  }

  const validateTarget = () => {
    if (!resumeFile) return 'Please upload your resume'
    if (!jd.trim()) return 'Job description is required'
    if (!target.role.trim()) return 'Target role is required'
    if (!target.company.trim()) return 'Company name is required'
    if (!target.experience.trim()) return 'Experience level is required'
    if (!target.skills.trim()) return 'Key skills are required'
    if (target.skills.trim().split(',').length < 2) return 'Enter at least 2 skills separated by commas'
    return null
  }

  const submitTarget = async () => {
    const err = validateTarget()
    if (err) { setTargetError(err); return }
    setTargetError('')
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('resume', resumeFile)
      formData.append('jd_text', jd)
      formData.append('role', target.role)
      formData.append('company', target.company)
      formData.append('experience', target.experience)
      formData.append('skills', target.skills)

      await axios.post(`${API}/session/target`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      })
      setTarget({ role: '', company: '', experience: '', skills: '' })
      setJd('')
      setFileName('')
      setResumeFile(null)
      setSubmitted(true)
      setTimeout(() => setSubmitted(false), 3000)
      fetchSessions()
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0a0a0a', color: '#f0f0f0' }}>

      <Sidebar active={active} setActive={setActive} />

      <main style={{ flex: 1, padding: '2.5rem 3rem', overflowY: 'auto' }}>

        <h1 style={{
          fontFamily: 'Space Grotesk, sans-serif',
          fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
          fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '0.5rem',
        }}>
          {email?.split('@')[0].toUpperCase()} Dashboard
        </h1>
        <div style={{ width: '60px', height: '2px', background: '#f0f0f0', marginBottom: '2.5rem' }} />

        {/* Stats */}
        {stats && (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1px', background: '#9c9999',
            border: '1px solid #9c9999', marginBottom: '2rem',
          }}>
            {[
              { label: 'TOTAL_SESSIONS', value: stats.total_sessions },
              { label: 'AVG_MATCH_SCORE', value: `${stats.avg_match_score}%` },
              { label: 'AVG_OVERALL_SCORE', value: `${stats.avg_overall_score}%` },
            ].map((stat) => (
              <div key={stat.label} style={{ background: '#0a0a0a', padding: '1.5rem 2rem' }}>
                <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '0.5rem', fontWeight: 700 }}>
                  {stat.label}
                </p>
                <p style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '2rem', fontWeight: 700 }}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Resume Module */}
        <div style={{ border: '1px solid #9c9999', padding: '2rem', marginBottom: '1.5rem' }}>
          <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '1rem' }}>
            MODULE // 01: RESUME_INGESTION
          </p>
          <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '1.8rem', fontWeight: 700, marginBottom: '1.5rem' }}>
            Resume Analysis
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'center' }}>
            <p style={{ color: '#9c9999', fontSize: '1rem', lineHeight: 1.7 }}>
              Drag and drop technical credentials for deep-scan semantic matching against system requirements.
            </p>
            <div
              style={{
                border: `2px dashed ${fileName ? '#22c55e' : '#9c9999'}`, padding: '2rem',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem',
                cursor: 'pointer', transition: 'all 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#ffffff'}
              onMouseLeave={e => e.currentTarget.style.borderColor = fileName ? '#22c55e' : '#9c9999'}
              onClick={() => document.getElementById('resume-upload').click()}
            >
              <span style={{ fontSize: '2rem', color: fileName ? '#22c55e' : '#9c9999' }}>
                {fileName ? '✓' : '↑'}
              </span>
              <p style={{ ...mono, fontSize: '0.75rem', color: fileName ? '#22c55e' : '#9c9999', letterSpacing: '0.1em' }}>
                {fileName ? fileName : 'DROP_FILE_HERE'}
              </p>
              <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999' }}>PDF, DOCX (MAX 2MB)</p>
              <input
                id="resume-upload"
                type="file"
                accept=".pdf,.docx"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files[0]
                  if (file) { setFileName(file.name); setResumeFile(file) }
                }}
              />
            </div>
          </div>
        </div>

        {/* JD Module */}
        <div style={{ border: '1px solid #9c9999', padding: '2rem', marginBottom: '1.5rem' }}>
          <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '1rem' }}>
            MODULE // 02: JOB_DESCRIPTION
          </p>
          <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '1.8rem', fontWeight: 700, marginBottom: '1.5rem' }}>
            Job Description Input
          </h2>
          <textarea
            value={jd}
            onChange={e => setJd(e.target.value)}
            placeholder="Paste target role specifications here for algorithmic comparison..."
            style={{
              width: '100%', minHeight: '180px',
              background: '#0d0d0d', border: '1px solid #9c9999',
              color: '#f0f0f0', padding: '1rem',
              ...mono, fontSize: '0.85rem', lineHeight: 1.7,
              outline: 'none', resize: 'vertical', boxSizing: 'border-box',
            }}
            onFocus={e => e.target.style.borderColor = '#ffffff'}
            onBlur={e => e.target.style.borderColor = '#9c9999'}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: jd.trim() ? '#22c55e' : '#9c9999',
              boxShadow: jd.trim() ? '0 0 6px #22c55e' : 'none'
            }} />
            <span style={{ ...mono, fontSize: '0.75rem', color: '#9c9999' }}>
              {jd.trim() ? 'READY_FOR_SYNC' : 'AWAITING_INPUT'}
            </span>
          </div>
        </div>

        {/* Target Parameters Module */}
        <div style={{ border: '1px solid #9c9999', padding: '2rem', marginBottom: '2rem' }}>
          <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '1rem' }}>
            MODULE // 03: TARGET_PARAMETERS
          </p>
          <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '1.8rem', fontWeight: 700, marginBottom: '1.5rem' }}>
            Target Parameters
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
            {[
              { key: 'role', label: 'TARGET_ROLE', placeholder: 'e.g. ML Engineer' },
              { key: 'company', label: 'COMPANY_NAME', placeholder: 'e.g. Google' },
              { key: 'experience', label: 'EXPERIENCE_LEVEL', placeholder: 'e.g. Fresher / 0-2 years' },
              { key: 'skills', label: 'KEY_SKILLS & TECHNOLOGIES', placeholder: 'e.g. Python, FastAPI, LangChain' },
            ].map((field) => (
              <div key={field.key}>
                <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '0.4rem' }}>
                  {field.label}
                </p>
                <input
                  value={target[field.key]}
                  onChange={e => setTarget({ ...target, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  style={{
                    width: '100%', background: '#0d0d0d',
                    border: '1px solid #9c9999', color: '#f0f0f0',
                    padding: '0.75rem 1rem', ...mono, fontSize: '0.85rem',
                    outline: 'none', boxSizing: 'border-box',
                  }}
                  onFocus={e => e.target.style.borderColor = '#ffffff'}
                  onBlur={e => e.target.style.borderColor = '#9c9999'}
                />
              </div>
            ))}
          </div>

          {targetError && (
            <p style={{
              ...mono, fontSize: '0.75rem', color: '#ef4444',
              marginBottom: '1rem', padding: '0.5rem 0.75rem',
              border: '1px solid #ef444433', background: '#ef444411',
            }}>
              ✗ {targetError}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {submitted
              ? <span style={{ ...mono, fontSize: '0.75rem', color: '#22c55e' }}>✓ PARAMETERS_SAVED</span>
              : <span />
            }
            <button
              onClick={submitTarget}
              disabled={submitting}
              style={{
                background: '#f0f0f0', color: '#0a0a0a',
                border: 'none', padding: '0.75rem 2rem',
                ...mono, fontSize: '0.8rem', letterSpacing: '0.1em',
                fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.6 : 1,
              }}
            >
              {submitting ? 'SAVING...' : '[ SUBMIT_PARAMETERS ]'}
            </button>
          </div>
        </div>

        {/* Sessions List */}
        {sessions.length > 0 && (
          <div style={{ border: '1px solid #1a1a1a', padding: '2rem' }}>
            <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '1.5rem', fontWeight: 700 }}>
              PAST_SESSIONS // AUDIT_LOG
            </p>
            {sessions.map((s, i) => (
              <div key={s._id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '1rem 0', borderTop: i === 0 ? 'none' : '1px solid #1a1a1a',
              }}>
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                  <span style={{ ...mono, fontSize: '0.75rem', color: '#9c9999' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span style={{ ...mono, fontSize: '0.8rem' }}>
                    SESSION_{s._id.slice(-6).toUpperCase()}
                  </span>
                  <span style={{ ...mono, fontSize: '0.75rem', color: '#9c9999' }}>
                    {new Date(s.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                  <span style={{ ...mono, fontSize: '0.75rem', color: s.match_score ? '#22c55e' : '#9c9999' }}>
                    MATCH: {s.match_score ?? '--'}
                  </span>
                  <span style={{
                    ...mono, fontSize: '0.75rem', letterSpacing: '0.1em',
                    padding: '0.2rem 0.6rem',
                    border: `1px solid ${s.status === 'IN_PROGRESS' ? '#f59e0b' : '#22c55e'}`,
                    color: s.status === 'IN_PROGRESS' ? '#f59e0b' : '#22c55e',
                  }}>
                    {s.status}
                  </span>
                </div>
              </div>
            ))}
            <div style={{ borderTop: '1px solid #1a1a1a' }} />
          </div>
        )}

        {loading && (
          <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', textAlign: 'center', marginTop: '3rem' }}>
            LOADING_SESSIONS...
          </p>
        )}

      </main>

      {/* Live Assistance */}
      <div style={{
        position: 'fixed', bottom: '2rem', right: '2rem',
        background: '#22c55e', padding: '0.75rem 1.25rem',
        display: 'flex', alignItems: 'center', gap: '0.75rem',
        cursor: 'pointer',
      }}>
        <span style={{ fontSize: '1.2rem' }}>💬</span>
        <div>
          <p style={{ ...mono, fontSize: '0.6rem', color: '#000', letterSpacing: '0.1em' }}>LIVE_ASSISTANCE</p>
          <p style={{ ...mono, fontSize: '0.75rem', color: '#000', fontWeight: 700 }}>CONSULT_ENGINEER</p>
        </div>
      </div>

    </div>
  )
}