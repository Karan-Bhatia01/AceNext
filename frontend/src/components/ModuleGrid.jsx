const modules = [
  {
    id: "01",
    tag: "SECURITY",
    title: "Fraud Detection",
    desc: "Scans job descriptions against 18K+ verified postings. Flags suspicious JDs before you invest time applying.",
  },
  {
    id: "02",
    tag: "PARSING",
    title: "Resume Matching",
    desc: "Semantic pipeline aligns your resume against JD requirements. Returns match score, skill gaps, and ATS alignment.",
  },
  {
    id: "03",
    tag: "SIMULATION",
    title: "Mock Interview",
    desc: "Role-specific questions generated from your resume and JD. Real-time emotion detection and speech transcription.",
  },
  {
    id: "04",
    tag: "ANALYTICS",
    title: "Performance Report",
    desc: "RAG-powered feedback engine scores technical accuracy, behavioral alignment, and communication fluency.",
  },
];

export default function ModuleGrid() {
  return (
    <section style={{
      maxWidth: '1100px',
      margin: '4rem auto',
      padding: '0 2rem',
    }}>
      {/* Section label */}
      <p style={{
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '1rem',
        color: '#9c9999',
        letterSpacing: '0.15em',
        marginBottom: '2rem',
        borderTop: '1px solid #1a1a1a',
        paddingTop: '2rem',
        fontWeight: 800,
      }}>
        MODULES // CORE_SERVICES
      </p>

      {/* Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: 'auto auto',
        gap: '2.5px',
        background: '#1a1a1a',
        border: '2.5px solid #1a1a1a',
      }}>
        {modules.map((mod, i) => (
          <div
            key={mod.id}
            style={{
              background: '#0a0a0a',
              padding: '2.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              gridColumn: i === 0 ? '1' : i === 1 ? '2' : i === 2 ? '1' : '2',
              minHeight: '220px',
              transition: 'background 0.27s',
              cursor: 'pointer',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#111'}
            onMouseLeave={e => e.currentTarget.style.background = '#0a0a0a'}
          >
            {/* Tag */}
            <p style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '0.75rem',
              color: '#9c9999',
              letterSpacing: '0.15em',
            }}>
              {mod.id} // {mod.tag}
            </p>

            {/* Title */}
            <h2 style={{
              fontFamily: 'Space Grotesk, sans-serif',
              fontSize: 'clamp(1.5rem, 3vw, 2.2rem)',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}>
              {mod.title}
            </h2>

            {/* Desc */}
            <p style={{
              color: '#666',
              fontSize: '0.95rem',
              lineHeight: 1.7,
              maxWidth: '380px',
            }}>
              {mod.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}