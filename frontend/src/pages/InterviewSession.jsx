import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'

const API = 'http://localhost:8000'
const mono = { fontFamily: 'JetBrains Mono, monospace' }
const FRAME_INTERVAL_MS = 4000

function formatElapsed(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const s = (totalSeconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function InterviewSession() {
  const navigate = useNavigate()
  const location = useLocation()
  const token = localStorage.getItem('token')

  const sessionId = location.state?.sessionId
  const questions = location.state?.questions || []

  const [currentIndex, setCurrentIndex] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [mediaError, setMediaError] = useState(null)
  const [micActive, setMicActive] = useState(false)
  const [ending, setEnding] = useState(false)
  const [endError, setEndError] = useState('')

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const recorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const frameIntervalRef = useRef(null)
  const timerIntervalRef = useRef(null)
  const setupDoneRef = useRef(false)

  // ── Guard: no session/questions, bounce back ──
  useEffect(() => {
    if (!sessionId || !questions.length) {
      navigate('/interview')
    }
  }, [])

  // ── Elapsed timer ──
  useEffect(() => {
    timerIntervalRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
    return () => clearInterval(timerIntervalRef.current)
  }, [])

  // ── Camera + mic setup (guarded against double-invocation, e.g. StrictMode) ──
  useEffect(() => {
    if (setupDoneRef.current) return
    setupDoneRef.current = true

    setupMedia()
    return () => {
      clearInterval(frameIntervalRef.current)
      streamRef.current?.getTracks().forEach(t => t.stop())
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
    }
  }, [])

  const setupMedia = async () => {
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        setMediaError('Camera access denied — emotion analysis will be skipped, but audio is still being recorded.')
      } catch {
        setMediaError('Camera and microphone access are required. Please allow access and reload the page.')
        return
      }
    }

    streamRef.current = stream

    if (stream.getVideoTracks().length && videoRef.current) {
      videoRef.current.srcObject = stream
      frameIntervalRef.current = setInterval(captureFrame, FRAME_INTERVAL_MS)
    }

    if (stream.getAudioTracks().length) {
      const audioStream = new MediaStream(stream.getAudioTracks())
      const recorder = new MediaRecorder(audioStream, { mimeType: 'audio/webm' })
      audioChunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }
      recorder.start()
      recorderRef.current = recorder
      setMicActive(true)
    }
  }

  const captureFrame = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)

    canvas.toBlob(async (blob) => {
      if (!blob) return
      const form = new FormData()
      form.append('session_id', sessionId)
      form.append('frame', blob, 'frame.jpg')
      try {
        await axios.post(`${API}/interview/analyze-frame`, form, {
          headers: { Authorization: `Bearer ${token}` }
        })
      } catch (err) {
        console.error('Frame analysis failed', err)
      }
    }, 'image/jpeg', 0.8)
  }

  const stopRecorderAndGetBlob = () => {
    return new Promise((resolve) => {
      const recorder = recorderRef.current
      if (!recorder) return resolve(null)
      if (recorder.state === 'inactive') {
        return resolve(new Blob(audioChunksRef.current, { type: 'audio/webm' }))
      }
      recorder.onstop = () => resolve(new Blob(audioChunksRef.current, { type: 'audio/webm' }))
      recorder.stop()
    })
  }

  const handleEndInterview = async () => {
    if (ending) return
    setEnding(true)
    setEndError('')

    clearInterval(frameIntervalRef.current)

    const audioBlob = await stopRecorderAndGetBlob()
    setMicActive(false)
    streamRef.current?.getTracks().forEach(t => t.stop())

    try {
      const calls = []

      if (audioBlob) {
        const transcribeForm = new FormData()
        transcribeForm.append('session_id', sessionId)
        transcribeForm.append('audio', audioBlob, 'interview.webm')
        calls.push(axios.post(`${API}/interview/transcribe`, transcribeForm, {
          headers: { Authorization: `Bearer ${token}` }
        }))
      }

      const finalizeForm = new FormData()
      finalizeForm.append('session_id', sessionId)
      calls.push(axios.post(`${API}/interview/finalize-emotion`, finalizeForm, {
        headers: { Authorization: `Bearer ${token}` }
      }))

      await Promise.all(calls)
      navigate('/interview/loading', { state: { sessionId } })
    } catch (err) {
      console.error(err)
      setEndError('Failed to close out the interview cleanly. Please try again.')
      setEnding(false)
    }
  }

  if (!sessionId || !questions.length) return null

  const q = questions[currentIndex]

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: '#f0f0f0', display: 'flex', flexDirection: 'column' }}>
      {/* ── Top bar ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '1.25rem 2rem', borderBottom: '1px solid #1a1a1a'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em' }}>
            INTERVIEW_SESSION
          </span>
          <span style={{ ...mono, fontSize: '0.85rem', color: '#f0f0f0' }}>
            {formatElapsed(elapsed)}
          </span>
        </div>

        <button
          onClick={handleEndInterview}
          disabled={ending}
          style={{
            background: '#ef4444', color: '#0a0a0a', border: 'none',
            padding: '0.6rem 1.4rem', ...mono, fontSize: '0.75rem',
            letterSpacing: '0.1em', fontWeight: 700,
            cursor: ending ? 'not-allowed' : 'pointer', opacity: ending ? 0.6 : 1,
          }}
        >
          {ending ? 'ENDING...' : '[ END_INTERVIEW ]'}
        </button>
      </div>

      {mediaError && (
        <p style={{
          ...mono, fontSize: '0.8rem', color: '#ef4444', margin: '1rem 2rem 0',
          padding: '0.75rem 1rem', border: '1px solid #ef444433', background: '#ef444411',
        }}>
          ✗ {mediaError}
        </p>
      )}

      {endError && (
        <p style={{
          ...mono, fontSize: '0.8rem', color: '#ef4444', margin: '1rem 2rem 0',
          padding: '0.75rem 1rem', border: '1px solid #ef444433', background: '#ef444411',
        }}>
          ✗ {endError}
        </p>
      )}

      {/* ── Main content ── */}
      <div style={{ flex: 1, display: 'flex', gap: '2rem', padding: '2rem', flexWrap: 'wrap' }}>
        {/* Question panel */}
        <div style={{ flex: '1 1 480px', minWidth: '320px' }}>
          <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '1rem' }}>
            QUESTION {currentIndex + 1} / {questions.length}
          </p>

          <div style={{ border: '1px solid #9c9999', padding: '2rem', minHeight: '220px' }}>
            <h2 style={{
              fontFamily: 'Space Grotesk, sans-serif', fontSize: '1.4rem',
              fontWeight: 600, lineHeight: 1.5, marginBottom: '1.5rem',
            }}>
              {q.question}
            </h2>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {[q.type, q.topic, q.difficulty].filter(Boolean).map((tag, i) => (
                <span key={i} style={{
                  ...mono, fontSize: '0.7rem', color: '#9c9999',
                  border: '1px solid #2a2a2a', padding: '0.25rem 0.65rem',
                  letterSpacing: '0.05em', textTransform: 'uppercase',
                }}>
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
            <button
              onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              style={navBtnStyle(currentIndex === 0)}
            >
              [ PREV ]
            </button>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {questions.map((_, i) => (
                <span
                  key={i}
                  onClick={() => setCurrentIndex(i)}
                  style={{
                    width: '8px', height: '8px', borderRadius: '50%', cursor: 'pointer',
                    background: i === currentIndex ? '#f0f0f0' : '#2a2a2a',
                  }}
                />
              ))}
            </div>

            <button
              onClick={() => setCurrentIndex(i => Math.min(questions.length - 1, i + 1))}
              disabled={currentIndex === questions.length - 1}
              style={navBtnStyle(currentIndex === questions.length - 1)}
            >
              [ NEXT ]
            </button>
          </div>
        </div>

        {/* Camera panel */}
        <div style={{ flex: '0 1 360px', minWidth: '280px' }}>
          <p style={{ ...mono, fontSize: '0.75rem', color: '#9c9999', letterSpacing: '0.15em', marginBottom: '1rem' }}>
            LIVE_FEED
          </p>
          <div style={{ border: '1px solid #9c9999', position: 'relative', aspectRatio: '4/3', background: '#000' }}>
            <video
              ref={videoRef}
              autoPlay muted playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div style={{
              position: 'absolute', top: '0.75rem', left: '0.75rem',
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              ...mono, fontSize: '0.7rem', color: '#f0f0f0',
              background: '#0a0a0acc', padding: '0.25rem 0.6rem',
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444', animation: 'pulse 1.5s infinite' }} />
              REC
            </div>
          </div>

          <div style={{
            border: '1px solid #9c9999', marginTop: '1rem', padding: '0.85rem 1rem',
            display: 'flex', alignItems: 'center', gap: '0.6rem',
          }}>
            <span style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: micActive ? '#ef4444' : '#3a3a3a',
              animation: micActive ? 'pulse 1.5s infinite' : 'none',
            }} />
            <span style={{ ...mono, fontSize: '0.75rem', letterSpacing: '0.1em', color: micActive ? '#f0f0f0' : '#9c9999' }}>
              {micActive ? 'MIC_RECORDING' : 'MIC_INACTIVE'}
            </span>
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }`}</style>
    </div>
  )
}

function navBtnStyle(disabled) {
  return {
    background: 'transparent', color: disabled ? '#3a3a3a' : '#f0f0f0',
    border: `1px solid ${disabled ? '#2a2a2a' : '#9c9999'}`,
    padding: '0.5rem 1.2rem', fontFamily: 'JetBrains Mono, monospace',
    fontSize: '0.75rem', letterSpacing: '0.1em',
    cursor: disabled ? 'not-allowed' : 'pointer',
  }
}