import type { FaceLandmarker } from '@mediapipe/tasks-vision'
import { useCallback, useEffect, useRef, useState } from 'react'

// Must match the installed @mediapipe/tasks-vision version (pinned in package.json).
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const SAMPLE_EVERY_MS = 200
const FACING_LIMIT_DEGREES = 20 // head turned further than this counts as looking away
const MIN_SAMPLES = 5

type FaceSummary = { samples: number; face_present_ratio: number; facing_ratio: number }

/**
 * Head direction from MediaPipe's 4x4 face transform (column-major). Returns degrees:
 * yaw is turning left/right, pitch is tilting up/down.
 */
function headAngles(matrix: ArrayLike<number>): { yaw: number; pitch: number } {
  const toDegrees = (radians: number) => (radians * 180) / Math.PI
  const r20 = matrix[2]
  const r21 = matrix[6]
  const r22 = matrix[10]
  return {
    yaw: toDegrees(Math.atan2(-r20, Math.hypot(r21, r22))),
    pitch: toDegrees(Math.atan2(r21, r22)),
  }
}

function isFacingScreen({ yaw, pitch }: { yaw: number; pitch: number }): boolean {
  return Math.abs(yaw) < FACING_LIMIT_DEGREES && Math.abs(pitch) < FACING_LIMIT_DEGREES
}

/**
 * Optional camera signals: is a face in frame, and is it facing the screen. Everything runs in
 * the browser; no video is uploaded. `endAnswer()` returns the tally since `beginAnswer()`.
 */
export function useFaceSignals() {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const video = useRef<HTMLVideoElement | null>(null)
  const cameraRef = useRef<MediaStream | null>(null)
  const landmarker = useRef<FaceLandmarker | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const tally = useRef({ samples: 0, present: 0, facing: 0 })

  const stop = useCallback(() => {
    window.clearInterval(timer.current)
    cameraRef.current?.getTracks().forEach((track) => track.stop())
    cameraRef.current = null
    video.current = null
    landmarker.current?.close()
    landmarker.current = null
    setStream(null)
  }, [])

  /** Turns the camera on and starts measuring. Returns false if the camera isn't available. */
  const start = useCallback(async (): Promise<boolean> => {
    try {
      const camera = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      cameraRef.current = camera
      const element = document.createElement('video')
      element.muted = true
      element.playsInline = true
      element.srcObject = camera
      await element.play()
      video.current = element
      setStream(camera)

      // Loaded only when needed: the model and its runtime are a few megabytes.
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
      const files = await FilesetResolver.forVisionTasks(WASM_URL)
      landmarker.current = await FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFacialTransformationMatrixes: true,
      })

      timer.current = window.setInterval(() => {
        if (!landmarker.current || element.readyState < 2) return
        const result = landmarker.current.detectForVideo(element, performance.now())
        const face = result.facialTransformationMatrixes?.[0]
        tally.current.samples++
        if (!face) return
        tally.current.present++
        if (isFacingScreen(headAngles(face.data))) tally.current.facing++
      }, SAMPLE_EVERY_MS)
      return true
    } catch {
      stop()
      return false
    }
  }, [stop])

  const beginAnswer = useCallback(() => {
    tally.current = { samples: 0, present: 0, facing: 0 }
  }, [])

  const endAnswer = useCallback((): FaceSummary | null => {
    const { samples, present, facing } = tally.current
    if (samples < MIN_SAMPLES) return null
    const round2 = (value: number) => Math.round(value * 100) / 100
    return { samples, face_present_ratio: round2(present / samples), facing_ratio: round2(facing / samples) }
  }, [])

  useEffect(() => stop, [stop])

  return { stream, start, stop, beginAnswer, endAnswer }
}
