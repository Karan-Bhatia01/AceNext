/** A transcribed word with its position in the audio, in milliseconds. */
export type Word = { text: string; start: number; end: number }

export type Delivery = {
  words: number
  speaking_seconds: number
  long_pauses: number
  longest_pause_seconds: number
  start_delay_seconds: number
  filler_count: number
}

const LONG_PAUSE_MS = 1500
// Live transcription drops "um" and "uh", so these are the fillers it does keep.
const FILLER_WORDS = new Set(['basically', 'actually', 'literally', 'honestly'])
const FILLER_PHRASES = ['you know', 'i mean', 'kind of', 'sort of']

function clean(text: string): string {
  return text.toLowerCase().replace(/[^a-z' ]/g, '')
}

function countFillers(words: string[]): number {
  const tokens = words.map(clean)
  const singles = tokens.filter((token) => FILLER_WORDS.has(token)).length
  const joined = ` ${tokens.join(' ')} `
  const phrases = FILLER_PHRASES.reduce((total, phrase) => total + joined.split(` ${phrase} `).length - 1, 0)
  return singles + phrases
}

/** How an answer was spoken: pace inputs, pauses, the wait before starting, and filler words. */
export function measureDelivery(words: Word[], answerStartedAtMs: number): Delivery | null {
  if (words.length === 0) return null
  const sorted = [...words].sort((a, b) => a.start - b.start)

  let longPauses = 0
  let longestPause = 0
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i].start - sorted[i - 1].end
    if (gap > LONG_PAUSE_MS) longPauses++
    longestPause = Math.max(longestPause, gap)
  }

  const round1 = (ms: number) => Math.round(ms / 100) / 10
  return {
    words: sorted.length,
    speaking_seconds: round1(sorted[sorted.length - 1].end - sorted[0].start),
    long_pauses: longPauses,
    longest_pause_seconds: round1(Math.max(0, longestPause)),
    start_delay_seconds: round1(Math.max(0, sorted[0].start - answerStartedAtMs)),
    filler_count: countFillers(sorted.map((w) => w.text)),
  }
}
