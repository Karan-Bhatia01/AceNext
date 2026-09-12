import { useNavigate } from 'react-router-dom'

const navItems = [
  { label: 'USER DASHBOARD', icon: '⊞' },
  { label: 'SKILL GAP ANALYSIS', icon: '📊' },
  { label: 'FRAUD DETECTOR', icon: '🛡' },
  { label: 'INTERVIEW MODE', icon: '💬' },
]

const mono = { fontFamily: 'JetBrains Mono, monospace' }

export default function Sidebar({ active, setActive }) {
  const navigate = useNavigate()
  const email = localStorage.getItem('email')

  const logout = () => {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <aside style={{
      width: '250px',
      minWidth: '250px',
      borderRight: '1px solid #9c9999',
      display: 'flex',
      flexDirection: 'column',
      padding: '2rem 0',
      minHeight: '100vh',
    }}>

      {/* Profile */}
      <div style={{ padding: '0 1.5rem', marginBottom: '2.5rem' }}>
        <div style={{
          width: '42px', height: '42px',
          background: '#1a1a1a', borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.2rem', marginBottom: '0.75rem',
        }}>
          👤
        </div>
        <p style={{ ...mono, fontSize: '0.85rem', fontWeight: 700 }}>AceNext</p>
        <p style={{ ...mono, fontSize: '0.7rem', color: '#9c9999', marginTop: '0.2rem' }}>
          {email?.split('@')[0].toUpperCase()}
        </p>
      </div>

      {/* Nav */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '0 1rem' }}>
        {navItems.map((item) => (
          <button
          key={item.label}
            onClick={() => {
              if (item.label === 'INTERVIEW MODE') {
                navigate('/interview')
              } else if (item.label === 'USER DASHBOARD') {
                navigate('/dashboard')
              } else {
                setActive(item.label)
              }
          }}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            padding: '0.75rem 1rem',
            background: active === item.label ? '#1a1a1a' : 'transparent',
            border: active === item.label ? '1px solid #9c9999' : '1px solid transparent',
            color: active === item.label ? '#f0f0f0' : '#9c9999',
            ...mono, fontSize: '0.78rem', letterSpacing: '0.08em',
            cursor: 'pointer', textAlign: 'left', width: '100%',
          }}
        >
          <span>{item.icon}</span>
          {item.label}
        </button>
        ))}
      </div>

      {/* New Session */}
      <div style={{ padding: '0 1.5rem', margin: '1.5rem 0' }}>
        <button
          onClick={() => navigate('/session/new')}
          style={{
            width: '100%', padding: '0.75rem',
            background: 'transparent',
            border: '1px solid #f0f0f0',
            color: '#f0f0f0',
            ...mono, fontSize: '0.75rem', letterSpacing: '0.1em',
            cursor: 'pointer',
          }}
        >
          [ NEW_SESSION ]
        </button>
      </div>

      {/* Bottom */}
      <div style={{ padding: '0 1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {[{ label: 'SUPPORT', icon: '?' }, { label: 'SIGN_OUT', icon: '→' }].map((item) => (
          <button
            key={item.label}
            onClick={item.label === 'SIGN_OUT' ? logout : undefined}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              padding: '0.75rem 1rem',
              background: 'transparent', border: 'none',
              color: '#f0f0f0', ...mono, fontSize: '0.8rem',
              letterSpacing: '0.08em', cursor: 'pointer', textAlign: 'left',
            }}
            onMouseEnter={e => e.currentTarget.style.color = '#f0f0f0'}
            onMouseLeave={e => e.currentTarget.style.color = '#9c9999'}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>
    </aside>
  )
}