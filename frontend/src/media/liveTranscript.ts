import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../lib/api'
import { measureDelivery, type Word } from './delivery'

const SAMPLE_RATE = 16_000
const STREAMING_URL = 'wss://streaming.assemblyai.com/v3/ws'

type TurnUpdate = { order: number; text: string; words: Word[]; endOfTurn: boolean }

/**
 * Reads one message from AssemblyAI's live API. Only "Turn" messages carry text. A turn has
 * really ended once AssemblyAI sends its final, formatted version.
 */
function readTurn(message: unknown): TurnUpdate | null {
  const turn = message as {
    type?: string
    turn_order?: number
    transcript?: string
    end_of_turn?: boolean
    turn_is_formatted?: boolean
    words?: { text: string; start: number; end: number }[]
  }
  if (turn?.type !== 'Turn' || typeof turn.turn_order !== 'number') return null
  return {
    order: turn.turn_order,
    text: turn.transcript ?? '',
    words: (turn.words ?? []).map(({ text, start, end }) => ({ text, start, end })),
    endOfTurn: Boolean(turn.end_of_turn && turn.turn_is_formatted),
  }
}

/** Each turn is re-sent as it grows, so keep the latest text per turn and join them in order. */
function joinTurns(turns: Map<number, string>): string {
  return [...turns.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, text]) => text)
    .join(' ')
    .trim()
}

type Callbacks = { onTurn: (turn: TurnUpdate) => void; onLevel: (level: number) => void; onError: (message: string) => void }
// audioMs: how much audio has been sent, which is the clock AssemblyAI's word timings use.
type Session = { stop: () => void; endTurn: () => void; audioMs: () => number }

/** Streams the microphone to AssemblyAI. Returns controls to end the current turn or stop. */
async function startTranscription({ onTurn, onLevel, onError }: Callbacks): Promise<Session> {
  const { token } = await api<{ token: string }>('/speech/token', { method: 'POST' })
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })

  const context = new AudioContext({ sampleRate: SAMPLE_RATE })
  try {
    await context.audioWorklet.addModule('/pcm-worklet.js')
  } catch (err) {
    stream.getTracks().forEach((track) => track.stop())
    context.close()
    throw err
  }
  const source = context.createMediaStreamSource(stream)
  const worklet = new AudioWorkletNode(context, 'pcm-worklet')
  const analyser = context.createAnalyser()
  analyser.fftSize = 512
  source.connect(analyser)
  source.connect(worklet)

  const socket = new WebSocket(`${STREAMING_URL}?sample_rate=${SAMPLE_RATE}&encoding=pcm_s16le&format_turns=true&token=${token}`)
  socket.onmessage = (event) => {
    const turn = readTurn(JSON.parse(event.data))
    if (turn) onTurn(turn)
  }
  socket.onerror = () => onError('Live transcription disconnected. Please try again.')
  let sentMs = 0
  worklet.port.onmessage = (event) => {
    if (socket.readyState !== WebSocket.OPEN) return
    socket.send(event.data)
    sentMs += ((event.data as ArrayBuffer).byteLength / 2 / SAMPLE_RATE) * 1000
  }

  // Microphone level for meters: the loudness (RMS) of each animation frame's samples.
  const samples = new Uint8Array(analyser.fftSize)
  let frame = 0
  const measure = () => {
    analyser.getByteTimeDomainData(samples)
    let sum = 0
    for (const sample of samples) sum += ((sample - 128) / 128) ** 2
    onLevel(Math.min(1, Math.sqrt(sum / samples.length) * 5))
    frame = requestAnimationFrame(measure)
  }
  measure()

  const sendIfOpen = (message: object) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }

  return {
    endTurn: () => sendIfOpen({ type: 'ForceEndpoint' }),
    audioMs: () => sentMs,
    stop: () => {
      cancelAnimationFrame(frame)
      sendIfOpen({ type: 'Terminate' })
      socket.close()
      source.disconnect()
      worklet.disconnect()
      stream.getTracks().forEach((track) => track.stop())
      context.close()
    },
  }
}

function friendlyError(err: unknown): string {
  if (err instanceof ApiError) return err.message
  if (err instanceof DOMException && err.name === 'NotAllowedError') return 'Microphone access was blocked. Allow it in your browser and try again.'
  if (err instanceof DOMException && err.name === 'NotFoundError') return 'No microphone was found.'
  return 'Could not start the microphone. Please try again in Chrome.'
}

/**
 * Live microphone transcription for React. `listen(false)` ignores speech (while the interviewer
 * talks); `listen(true)` starts a fresh answer. `onUpdate` hears every change, flagged when a turn ends.
 */
export function useLiveTranscript(onUpdate?: (endOfTurn: boolean) => void) {
  const [status, setStatus] = useState<'idle' | 'starting' | 'listening'>('idle')
  const [transcript, setTranscript] = useState('')
  const [level, setLevel] = useState(0)
  const [error, setError] = useState('')
  const session = useRef<Session | null>(null)
  const turns = useRef(new Map<number, string>())
  const turnWords = useRef(new Map<number, Word[]>())
  const answerStartedAt = useRef(0)
  const listening = useRef(true)
  const firstUsableTurn = useRef(0)
  const latestTurn = useRef(-1)
  const onUpdateRef = useRef(onUpdate)

  useEffect(() => {
    onUpdateRef.current = onUpdate
  }, [onUpdate])

  const handleTurn = useCallback((turn: TurnUpdate) => {
    latestTurn.current = Math.max(latestTurn.current, turn.order)
    if (!listening.current || turn.order < firstUsableTurn.current) return
    turns.current.set(turn.order, turn.text)
    turnWords.current.set(turn.order, turn.words)
    setTranscript(joinTurns(turns.current))
    onUpdateRef.current?.(turn.endOfTurn)
  }, [])

  const stop = useCallback(() => {
    session.current?.stop()
    session.current = null
    setStatus('idle')
    setLevel(0)
  }, [])

  /** Starts the mic. Returns false (and sets `error`) if it couldn't. */
  const start = useCallback(async (): Promise<boolean> => {
    setError('')
    setTranscript('')
    turns.current.clear()
    turnWords.current.clear()
    setStatus('starting')
    try {
      session.current = await startTranscription({
        onTurn: handleTurn,
        onLevel: setLevel,
        onError: (message) => {
          setError(message)
          stop()
        },
      })
      setStatus('listening')
      return true
    } catch (err) {
      setError(friendlyError(err))
      setStatus('idle')
      return false
    }
  }, [handleTurn, stop])

  const listen = useCallback((on: boolean) => {
    listening.current = on
    if (on) {
      // Close whatever turn is open (it may hold the interviewer's voice) and start clean.
      session.current?.endTurn()
      firstUsableTurn.current = latestTurn.current + 1
      answerStartedAt.current = session.current?.audioMs() ?? 0
      turns.current.clear()
      turnWords.current.clear()
      setTranscript('')
    }
  }, [])

  /** How the current answer was spoken, from the words' timings. */
  const measure = useCallback(() => measureDelivery([...turnWords.current.values()].flat(), answerStartedAt.current), [])

  useEffect(() => () => session.current?.stop(), [])

  return { status, transcript, level, error, start, stop, listen, measure }
}
