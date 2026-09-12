import { useNavigate } from 'react-router-dom'


export default function Navbar() {
  const navigate = useNavigate()
  return (
    <nav style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem 2rem',
      borderBottom: '2px solid #1a1a1a',
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '0.8rem',
      letterSpacing: '0.1em',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      background: '#0a0a0a',
    }}>
      <div style={{ color: '#f0f0f0', fontWeight: 700, fontSize: '1.2rem' }}>
        ACENEXT
      </div>

      <div style={{ display: 'flex', gap: '2rem', color: '#666' }}>
        <span style={{ color: '#f0f0f0', borderBottom: '2px solid #f0f0f0', paddingBottom: '2px', cursor: 'pointer' }}>HOME</span>
        <span style={{ cursor: 'pointer',color: '#9c9999' }}>FEATURES</span>
        <span style={{ cursor: 'pointer',color: '#9c9999' }}>ABOUT US</span>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button onClick={() => navigate('/login')}
        style={{
          background: 'transparent',
          border: '2px solid #333',
          color: '#f0f0f0',
          padding: '0.4rem 1rem',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.8rem',
          letterSpacing: '0.1em',
          cursor: 'pointer',
        }}>
          LOGIN
        </button>
        <button onClick={() => navigate('/signup')}
        style={{
          background: '#f0f0f0',
          border: '1px solid #f0f0f0',
          color: '#0a0a0a',
          padding: '0.4rem 1rem',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.8rem',
          letterSpacing: '0.1em',
          cursor: 'pointer',
          fontWeight: 700,
        }}>
          SIGNUP
        </button>
      </div>
    </nav>
  )
}