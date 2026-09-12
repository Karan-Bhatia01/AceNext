const links = {
  SYSTEM: ["TERMINAL", "SIMULATION", "ANALYTICS"],
  LEGAL: ["PRIVACY", "TERMS", "COMPLIANCE"],
};

export default function Footer() {
  return (
    <footer style={{
      borderTop: '1px solid #3e3d3d',
      marginTop: '6rem',
      padding: '3rem 2rem',
      maxWidth: '1100px',
      margin: '6rem auto 0',
    }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr 1fr 1fr',
        gap: '2rem',
        marginBottom: '3rem',
      }}>
        {/* Brand */}
        <div>
          <p style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 700,
            fontSize: '0.9rem',
            letterSpacing: '0.1em',
            marginBottom: '0.75rem',
          }}>
            ACENEXT
          </p>
          <p style={{
            color: '#9c9999',
            fontSize: '0.8rem',
            lineHeight: 1.7,
            maxWidth: '220px',
            fontFamily: 'JetBrains Mono, monospace',
          }}>
            AI-powered placement prep for the serious candidate.
          </p>
        </div>

        {/* Link columns */}
        {Object.entries(links).map(([section, items]) => (
          <div key={section}>
            <p style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '0.7rem',
              color: '#9c9999',
              letterSpacing: '0.15em',
              marginBottom: '1rem',
            }}>
              {section}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {items.map((item) => (
                <span
                  key={item}
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '0.75rem',
                    color: '#9c9999',
                    cursor: 'pointer',
                    letterSpacing: '0.05em',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = '#f0f0f0'}
                  onMouseLeave={e => e.currentTarget.style.color = '#9c9999'}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}

        {/* Status */}
        <div>
          <p style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.7rem',
            color: '#9c9999',
            letterSpacing: '0.15em',
            marginBottom: '1rem',
          }}>
            STATUS
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 6px #22c55e',
            }} />
            <span style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '0.75rem',
              color: '#9c9999',
            }}>
              ALL_SYSTEMS_NOMINAL
            </span>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{
        borderTop: '1px solid #3e3d3d',
        paddingTop: '1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <p style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.75rem',
          color: '#9c9999',
          letterSpacing: '0.1em',
        }}>
          © 2025 ACENEXT // ALL RIGHTS RESERVED
        </p>
        <p style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.75rem',
          color: '#9c9999',
          letterSpacing: '0.1em',
        }}>
          LATENCY: 12MS // REGION: GLOBAL
        </p>
      </div>
    </footer>
  );
}