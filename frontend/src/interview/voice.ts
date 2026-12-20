import { apiBlob } from '../lib/api'

type VoiceKind = 'elevenlabs' | 'browser' | 'none'

/** A line being spoken. `done` settles when it finishes or is stopped. */
export type Speech = { done: Promise<void>; stop: () => void }

function speakWithBrowser(text: string): Speech {
  if (!('speechSynthesis' in window)) return { done: Promise.resolve(), stop: () => {} }
  const utterance = new SpeechSynthesisUtterance(text)
  const done = new Promise<void>((resolve) => {
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
  })
  window.speechSynthesis.speak(utterance)
  return { done, stop: () => window.speechSynthesis.cancel() }
}

function playAudio(blob: Blob): Speech {
  const url = URL.createObjectURL(blob)
  const audio = new Audio(url)
  let finish = () => {}
  const done = new Promise<void>((resolve) => {
    finish = () => {
      URL.revokeObjectURL(url)
      resolve()
    }
    audio.onended = finish
    audio.onerror = finish
  })
  audio.play().catch(finish)
  return {
    done,
    stop: () => {
      audio.pause()
      finish()
    },
  }
}

/**
 * Speaks one of the interviewer's lines. ElevenLabs when available; if it fails (for example the
 * free credits ran out) the browser's built-in voice reads it instead, so the interview carries on.
 */
export async function speak(text: string, voice: VoiceKind, audioPath: string): Promise<Speech> {
  if (voice === 'none') return { done: Promise.resolve(), stop: () => {} }
  if (voice === 'elevenlabs') {
    try {
      return playAudio(await apiBlob(audioPath))
    } catch {
      // fall through to the browser voice
    }
  }
  return speakWithBrowser(text)
}
