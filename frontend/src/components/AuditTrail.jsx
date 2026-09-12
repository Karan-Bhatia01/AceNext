const logs = [
  {
    id: "01",
    title: "RESUME_SCAN // DATA_SCIENTIST_ROLE",
    score: "94.2",
  },
  {
    id: "02",
    title: "JD_AUDIT // FRAUD_CHECK_PASSED",
    score: "87.5",
  },
  {
    id: "03",
    title: "MOCK_INTERVIEW // ML_ENGINEER_SIM",
    score: "91.0",
  },
  {
    id: "04",
    title: "PERFORMANCE_REPORT // GENAI_ROLE",
    score: "88.7",
  },
];

export default function AuditTrail() {
  return (
    <section style={{
      maxWidth: '1100px',
      margin: '4rem auto',
      padding: '0 2rem',
    }}>
      {/* Header row */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        borderTop: '1px solid #1a1a1a',
        paddingTop: '2rem',
        marginBottom: '2rem',
      }}>
        <div>
          <p style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.8rem',
            color: '#9c9999',
            letterSpacing: '0.15em',
            marginBottom: '0.5rem',
          }}>
            SYSTEM // AUDIT_TRAIL
          </p>
          <h2 style={{
            fontFamily: 'Space Grotesk, sans-serif',
            fontSize: 'clamp(1.8rem, 4vw, 3rem)',
            fontWeight: 700,
            letterSpacing: '-0.02em',
          }}>
            THE AUDIT TRAIL.
          </h2>
          <p style={{
            color: '#9c9999',
            fontSize: '0.9rem',
            marginTop: '0.5rem',
          }}>
            Recent sessions and verified evaluations.
          </p>
        </div>
        <span style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.8rem',
          color: '#9c9999',
          letterSpacing: '0.1em',
          cursor: 'pointer',
        }}>
          VIEW_ALL_LOGS →
        </span>
      </div>

      {/* Log rows */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {logs.map((log) => (
          <div
            key={log.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 0',
              borderTop: '1px solid #9c9999',
              cursor: 'pointer',
              transition: 'padding-left 0.2s',
    
            }}
            onMouseEnter={e => e.currentTarget.style.paddingLeft = '0.5rem'}
            onMouseLeave={e => e.currentTarget.style.paddingLeft = '0'}
          >
            <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
              <span style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '0.8rem',
                color: '#9c9999',
              }}>
                {log.id}
              </span>
              <span style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '0.85rem',
                color: '#f0f0f0',
                letterSpacing: '0.05em',
              }}>
                {log.title}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '0.85rem',
                color: '#f0f0f0',
              }}>
                SCORE: {log.score}
              </span>
              <span style={{ color: '#9c9999' }}>›</span>
            </div>
          </div>
        ))}
        {/* Bottom border */}
        <div style={{ borderTop: '1px solid #9c9999' }} />
      </div>
    </section>
  );
}