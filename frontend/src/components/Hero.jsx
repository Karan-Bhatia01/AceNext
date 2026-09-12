import { useEffect, useState } from "react";

const phrases = ["RESUME POWER.", "INTERVIEW SKILLS.", "PLACEMENT JOURNEY."];

export default function Hero() {
  const [displayed, setDisplayed] = useState("");  // Stores the currently visible text on screen 
  const [phraseIndex, setPhraseIndex] = useState(0); // Current index being shown from the phrases array 
  const [charIndex, setCharIndex] = useState(0); // Tracks the number of characters being shown on the screen 
  const [deleting, setDeleting] = useState(false); // Controls whether the animation is: Typing → false Deleting → true

  useEffect(() => {
    const current = phrases[phraseIndex];
    const speed = deleting ? 40 : 80;  // 40ms for deleting the characters and 80ms to write the characters

    const timeout = setTimeout(() => {
      if (!deleting) {
        setDisplayed(current.slice(0, charIndex + 1));  // types the word char by char
        console.log(current[0])
        if (charIndex + 1 === current.length) { // checks the word has been written then changes its state after 1.5 seconds
          setTimeout(() => setDeleting(true), 1500); 
        } else {
          setCharIndex((c) => c + 1); // types the word 
        }
      } else {
        setDisplayed(current.slice(0, charIndex - 1));
        if (charIndex - 1 === 0) {
          setDeleting(false);
          setPhraseIndex((i) => (i + 1) % phrases.length);
          setCharIndex(0);
        } else {
          setCharIndex((c) => c - 1);
        }
      }
    }, speed); // speed as dependancy 

    return () => clearTimeout(timeout);
  }, [charIndex, deleting, phraseIndex]);

  return (
    <section style={{
      padding: '6rem 2rem 4rem',
      maxWidth: '1100px',
      margin: '0 auto',
    }}>
      {/* Tag line */}
      <p style={{
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '0.8rem',
        color: '#9c9999',
        letterSpacing: '0.15em',
        marginBottom: '1.5rem',
        fontWeight: 800,
      }}>
        SMART. PERSONALIZED. SKILLED. HIRED.
      </p>

      {/* Main heading */}
      <h1 style={{
        fontFamily: 'Space Grotesk, sans-serif',
        fontSize: 'clamp(2.5rem, 6vw, 5rem)',
        fontWeight: 700,
        lineHeight: 1.05,
        letterSpacing: '-0.02em',
        marginBottom: '1.5rem',
      }}>
        ENGINEER YOUR<br />
        <span style={{ color: '#666' }}>{displayed}</span>
        <span style={{ animation: 'blink 1s infinite' }}>|</span>
      </h1>

      {/* Subtext */}
      <p style={{
        color: '#9c9999',
        fontSize: '1rem',
        maxWidth: '480px',
        lineHeight: 1.7,
        marginBottom: '2.5rem',
      }}>
        Complete placement preparation powered by AI: Resume intelligence, mock interviews, fraud detection, and performance analytics.
      </p>

      {/* CTAs */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <button style={{
          background: '#f0f0f0',
          color: '#0a0a0a',
          border: 'none',
          padding: '0.75rem 1.75rem',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.8rem',
          letterSpacing: '0.1em',
          fontWeight: 800,
          cursor: 'pointer',
        }}>
          [ START_SESSION ]
        </button>
        <span style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.8rem',
          color: '#9c9999',
          cursor: 'pointer',
          letterSpacing: '0.1em',
          fontWeight: 800,
        }}>
          VIEW FEATURES →
        </span>
      </div>

      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </section>
  );
}