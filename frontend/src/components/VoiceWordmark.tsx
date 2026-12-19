import { useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { useRevealProgress } from './useRevealProgress'

const TEXT = 'AceNext'
const FONT = '"Cabinet Grotesk", "Switzer", sans-serif'
const PLAYBACK_MS = 4200 // one pass of the playhead across the word
const PAUSE_MS = 1800 // rest between passes

type Segment = { center: number; half: number }
type Column = { x: number; segments: Segment[] }

/**
 * Slices the word into thin vertical columns. For each column, keeps the stretches that fall
 * inside a letter, so drawing one bar per stretch rebuilds the word as a waveform.
 */
function buildColumns(width: number, height: number, step: number): Column[] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []

  let size = height
  ctx.font = `800 ${size}px ${FONT}`
  ctx.letterSpacing = '-0.02em'
  size *= Math.min(1, (width * 0.96) / ctx.measureText(TEXT).width)
  ctx.font = `800 ${size}px ${FONT}`
  ctx.textAlign = 'center'
  const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = ctx.measureText(TEXT)
  ctx.fillText(TEXT, width / 2, (height + ascent - descent) / 2)

  const pixels = ctx.getImageData(0, 0, width, height).data
  const columns: Column[] = []
  for (let x = step / 2; x < width; x += step) {
    const segments: Segment[] = []
    let start = -1
    for (let y = 0; y <= height; y++) {
      const inside = y < height && pixels[(y * width + Math.floor(x)) * 4 + 3] > 128
      if (inside && start < 0) start = y
      if (!inside && start >= 0) {
        segments.push({ center: (start + y) / 2, half: (y - start) / 2 })
        start = -1
      }
    }
    if (segments.length) columns.push({ x, segments })
  }
  return columns
}

/** A hex colour like #ededed at the given opacity, in a form canvas gradients accept. */
function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const full = value.length === 3 ? [...value].map((c) => c + c).join('') : value
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
  return Number.isNaN(r) ? hex : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const easeOut = (t: number) => 1 - (1 - t) ** 3

/**
 * The footer wordmark as a voice recording: the word is made of waveform bars that grow in as
 * you scroll to the end. A playhead passes over it now and then, lighting the bars it crosses;
 * moving the pointer over the word scrubs the playhead and makes the bars near it speak.
 */
export function VoiceWordmark() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progress = useRevealProgress(canvasRef)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    let columns: Column[] = []
    let width = 0
    let height = 0
    let barWidth = 2
    let barFill: CanvasGradient | string = '#ededed'
    let frame = 0
    let visible = false
    let playhead = -1000
    const pointer = { x: 0, active: false }
    const styles = getComputedStyle(canvas)
    const fg = styles.getPropertyValue('--fg').trim() || '#ededed'
    const accent = styles.getPropertyValue('--accent').trim() || '#3291ff'

    async function setup() {
      if (!canvas || !ctx) return
      await document.fonts.load(`800 100px ${FONT}`).catch(() => undefined)
      width = canvas.clientWidth
      height = canvas.clientHeight
      const ratio = window.devicePixelRatio || 1
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      const step = Math.max(5, Math.round(width / 250))
      barWidth = Math.max(1.5, step * 0.42)
      columns = buildColumns(width, height, step)

      // Bars are bright at the top and soften towards the bottom, like light falling on them.
      const gradient = ctx.createLinearGradient(0, 0, 0, height)
      gradient.addColorStop(0, fg)
      gradient.addColorStop(1, withAlpha(fg, 0.3))
      barFill = gradient
      draw(performance.now())
    }

    /** Where the playhead is: under the pointer, or on its regular pass across the word. */
    function movePlayhead(now: number) {
      if (pointer.active) {
        playhead += (pointer.x - playhead) * 0.18
        return
      }
      const elapsed = now % (PLAYBACK_MS + PAUSE_MS)
      playhead = elapsed < PLAYBACK_MS ? -0.1 * width + (elapsed / PLAYBACK_MS) * 1.2 * width : -1000
    }

    function draw(now: number) {
      if (!ctx) return
      const assembled = reduceMotion ? 1 : clamp01((progress.get() - 0.05) / 0.75)
      if (!reduceMotion) movePlayhead(now)
      const reach = width * 0.07 // how far either side of the playhead bars react
      // Bars right under the playhead are fully lit; the ones beside them are half lit,
      // so the light fades in and out instead of switching on with a hard edge.
      const plain = new Path2D()
      const lit = new Path2D()
      const halfLit = new Path2D()

      for (const { x, segments } of columns) {
        const grown = easeOut(clamp01((assembled - (x / width) * 0.35) / 0.5))
        if (grown === 0) continue
        const closeness = reduceMotion ? 0 : Math.max(0, 1 - Math.abs(x - playhead) / reach)
        const speech = closeness * (pointer.active ? 0.22 : 0.12) * Math.sin(now * 0.014 + x * 0.09)
        const scale = grown * (1 + speech)
        const path = closeness > 0.55 ? lit : closeness > 0.15 ? halfLit : plain
        for (const { center, half } of segments) {
          const reachY = half * scale
          path.moveTo(x, center - reachY)
          path.lineTo(x, center + reachY)
        }
      }

      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      ctx.lineWidth = barWidth
      ctx.strokeStyle = barFill
      ctx.stroke(plain)
      ctx.save()
      ctx.strokeStyle = accent
      ctx.globalAlpha = 0.5
      ctx.stroke(halfLit)
      ctx.globalAlpha = 1
      ctx.shadowColor = accent
      ctx.shadowBlur = 14
      ctx.stroke(lit)
      ctx.restore()
    }

    function loop(now: number) {
      draw(now)
      frame = visible ? requestAnimationFrame(loop) : 0
    }

    // Only animate while the wordmark is on screen.
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame && !reduceMotion) frame = requestAnimationFrame(loop)
    })
    watcher.observe(canvas)

    const resizer = new ResizeObserver(() => setup())
    resizer.observe(canvas)

    function move(event: PointerEvent) {
      pointer.x = event.clientX - canvas!.getBoundingClientRect().left
      if (!pointer.active) playhead = pointer.x
      pointer.active = true
    }
    const leave = () => {
      pointer.active = false
    }
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)

    return () => {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      resizer.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
    }
  }, [progress, reduceMotion])

  return <canvas ref={canvasRef} aria-hidden="true" className="block aspect-[4/1] w-full cursor-crosshair" />
}
