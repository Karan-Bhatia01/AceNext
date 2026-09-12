import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'

export default function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', confirm_password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const validate = () => {
    if (!form.email) return 'Email is required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Invalid email format'
    if (!form.password) return 'Password is required'
    if (form.password.length < 6) return 'Password must be at least 6 characters'
    if (form.password !== form.confirm_password) return 'Passwords do not match'
    return null
  }

  const submit = async () => {
    setError('')
    const err = validate()
    if (err) { setError(err); return }
    setLoading(true)
    try {
      const res = await axios.post('http://localhost:8000/auth/signup', form)
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('email', res.data.email)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Signup failed')
    } finally {
      setLoading(false)
    }
  }

  const fields = [
    { name: 'email', type: 'text', label: 'EMAIL' },
    { name: 'password', type: 'password', label: 'PASSWORD' },
    { name: 'confirm_password', type: 'password', label: 'CONFIRM_PASSWORD' },
  ]

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0a0a0a',
    }}>
      <div style={{
        border: '2px solid #9c9999',
        padding: '3rem',
        width: '100%',
        maxWidth: '420px',
        borderRadius: '25px',
      }}>
        <p style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.8rem',
          color: '#9c9999',
          letterSpacing: '0.15em',
          marginBottom: '1rem',
        }}>
          REGISTER
        </p>
        <h1 style={{
          fontFamily: 'Space Grotesk, sans-serif',
          fontSize: '2rem',
          fontWeight: 700,
          marginBottom: '2rem',
          letterSpacing: '-0.02em',
        }}>
          SIGNUP
        </h1>

        {fields.map((field) => (
          <div key={field.name} style={{ marginBottom: '1rem' }}>
            <p style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '0.7rem',
              color: '#9c9999',
              letterSpacing: '0.15em',
              marginBottom: '0.4rem',
            }}>
              {field.label}
            </p>
            <input
              name={field.name}
              type={field.type}
              value={form[field.name]}
              onChange={handle}
              placeholder={
                field.name === 'email' ? 'you@example.com' :
                field.name === 'password' ? 'min 6 characters' :
                're-enter password'
              }
              style={{
                width: '100%',
                background: 'transparent',
                border: '1px solid #9c9999',
                color: '#f0f0f0',
                padding: '0.75rem 1rem',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '0.85rem',
                outline: 'none',
                boxSizing: 'border-box',
                borderRadius: '4px',
              }}
              onFocus={e => e.target.style.borderColor = '#f0f0f0'}
              onBlur={e => e.target.style.borderColor = '#9c9999'}
            />
          </div>
        ))}

        {error && (
          <p style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.75rem',
            color: '#ef4444',
            marginBottom: '1rem',
            padding: '0.5rem 0.75rem',
            border: '1px solid #ef444433',
            background: '#ef444411',
          }}>
            ✗ {error}
          </p>
        )}

        <button
          onClick={submit}
          disabled={loading}
          style={{
            width: '100%',
            background: '#f0f0f0',
            color: '#0a0a0a',
            border: 'none',
            padding: '0.85rem',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.8rem',
            letterSpacing: '0.1em',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            marginTop: '0.5rem',
            opacity: loading ? 0.6 : 1,
            borderRadius: '4px',
          }}
        >
          {loading ? 'CREATING ACCOUNT...' : '[ CREATE ACCOUNT ]'}
        </button>

        <p style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.75rem',
          color: '#9c9999',
          marginTop: '1.5rem',
          textAlign: 'center',
        }}>
          HAVE AN ACCOUNT?{' '}
          <Link to="/login" style={{ color: '#f0f0f0', textDecoration: 'none' }}>
            LOGIN →
          </Link>
        </p>
      </div>
    </div>
  )
}