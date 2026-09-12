import { useNavigate, useLocation } from 'react-router-dom'

const mono = { fontFamily: 'JetBrains Mono, monospace' }

// Keys we render with dedicated styling when present. Anything else in the
// report still gets rendered generically below, so nothing is silently lost.
const KNOWN_LIST_KEYS = ['strengths', 'weaknesses', 'improvements', 'suggestions', 'highlights']
const KNOWN_TEXT_KEYS = ['summary', 'feedback', 'overview']

function titleCase(key) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function GenericValue({ value }) {
  if (Array.isArray(value)) {
    return (
      <ul style={{ color: '#d0d0d0', fontSize: '0.9rem', lineHeight: 1.8, paddingLeft: '1.2rem' }}>
        {value.map((item, i) => (
          <li key={i}>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</li>
        ))}
      </ul>
    )
  }
  if (typeof value === 'object' && value !== null) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {Object.entries(value).map(([k, v]) => (
          <div key={k} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.85rem' }}>
            <span style={{ ...mono, color: '#9c9999' }}>{titleCase(k)}:</span>
            <span style={{ color: '#d0d0d0' }}>{String(v)}</span>
          </div>
        ))}
      </div>
    )
  }
  return <p style={{ color: '#d0d0d0', fontSize: '0.9rem', lineHeight: 1.7 }}>{String(value)}</p>
}

export default function InterviewReport() {
  const navigate = useNavigate()
  const location = useLocation()
  const report = location.state?.report

  if (!report) {
    return (
      <div style={{
        minHeight: '100vh', background: '#0a0a0a', color: '#f0f0f0',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: '1.5rem',
      }}>
        <p style={{ ...mono, fontSize: '0.85rem', color: '#9c9999' }}>
          NO_REPORT_DATA_FOUND
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          style={{
            background: '#f0f0f0', color: '#0a0a0a', border: 'none',
            padding: '0.85rem 2rem', ...mono, fontSize: '0.8rem',
            letterSpacing: '0.1em', fontWeight: 700, cursor: 'pointer',
          }}
        >
          [ BACK_TO_DASHBOARD ]
        </button>
      </div>
    )
  }

  const { overall, ...rest } = report
  const knownLists = KNOWN_LIST_KEYS.filter(k => rest[k] !== undefined)
  const knownTexts = KNOWN_TEXT_KEYS.filter(k => rest[k] !== undefined)
  const otherKeys = Object.keys(rest).filter(
    k => !knownLists.includes(k) && !knownTexts.includes(k)
  )

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: '#f0f0f0' }}>
      <main style={{ maxWidth: '760px', margin: '0 auto', padding: '3rem 2rem' }}>
        <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '0.5rem' }}>
          MODULE // INTERVIEW_REPORT
        </p>
        <h1 style={{
          fontFamily: 'Space Grotesk, sans-serif', fontSize: 'clamp(1.8rem, 4vw, 2.5rem)',
          fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '2rem',
        }}>
          Performance Report
        </h1>

        {overall !== undefined && (
          <div style={{
            border: '1px solid #9c9999', padding: '2rem', marginBottom: '2rem',
            display: 'flex', alignItems: 'baseline', gap: '1rem',
          }}>
            <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '3.5rem', fontWeight: 700 }}>
              {overall}
            </span>
            <span style={{ ...mono, fontSize: '0.8rem', color: '#9c9999', letterSpacing: '0.1em' }}>
              OVERALL_SCORE
            </span>
          </div>
        )}

        {knownTexts.map(key => (
          <section key={key} style={{ marginBottom: '2rem' }}>
            <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '0.75rem' }}>
              {titleCase(key).toUpperCase()}
            </p>
            <p style={{ color: '#d0d0d0', fontSize: '0.95rem', lineHeight: 1.8 }}>{rest[key]}</p>
          </section>
        ))}

        {knownLists.map(key => (
          <section key={key} style={{ marginBottom: '2rem' }}>
            <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '0.75rem' }}>
              {titleCase(key).toUpperCase()}
            </p>
            <div style={{ border: '1px solid #2a2a2a', padding: '1.5rem' }}>
              <GenericValue value={rest[key]} />
            </div>
          </section>
        ))}

        {otherKeys.length > 0 && (
          <section style={{ marginBottom: '2rem' }}>
            <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '0.75rem' }}>
              ADDITIONAL_DETAILS
            </p>
            {otherKeys.map(key => (
              <div key={key} style={{ border: '1px solid #2a2a2a', padding: '1.5rem', marginBottom: '1rem' }}>
                <p style={{ ...mono, fontSize: '0.7rem', color: '#9c9999', letterSpacing: '0.1em', marginBottom: '0.6rem' }}>
                  {titleCase(key).toUpperCase()}
                </p>
                <GenericValue value={rest[key]} />
              </div>
            ))}
          </section>
        )}

        <button
          onClick={() => navigate('/dashboard')}
          style={{
            background: '#f0f0f0', color: '#0a0a0a', border: 'none',
            padding: '0.85rem 2rem', ...mono, fontSize: '0.8rem',
            letterSpacing: '0.1em', fontWeight: 700, cursor: 'pointer', marginTop: '1rem',
          }}
        >
          [ BACK_TO_DASHBOARD ]
        </button>
      </main>
    </div>
  )
}