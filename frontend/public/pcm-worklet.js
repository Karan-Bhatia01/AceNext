// Runs on the browser's audio thread. Collects microphone samples (already at 16 kHz,
// because the AudioContext is created at that rate), converts them to 16-bit integers,
// and posts them in 50 ms chunks, which is the format AssemblyAI's live API expects.
const CHUNK_SAMPLES = 800 // 50 ms at 16,000 samples a second

class PcmWorklet extends AudioWorkletProcessor {
  constructor() {
    super()
    this.chunk = new Int16Array(CHUNK_SAMPLES)
    this.filled = 0
  }

  process(inputs) {
    const samples = inputs[0][0]
    if (!samples) return true

    for (const sample of samples) {
      this.chunk[this.filled++] = Math.max(-1, Math.min(1, sample)) * 0x7fff
      if (this.filled === CHUNK_SAMPLES) {
        this.port.postMessage(this.chunk.buffer, [this.chunk.buffer])
        this.chunk = new Int16Array(CHUNK_SAMPLES)
        this.filled = 0
      }
    }
    return true
  }
}

registerProcessor('pcm-worklet', PcmWorklet)
