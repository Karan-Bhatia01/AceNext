import { Video } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { secondaryButton } from '../components/styles'

/** Optional camera check. The video only ever plays on this page; nothing is sent anywhere. */
export function CameraPreview() {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [state, setState] = useState<'off' | 'on' | 'blocked'>('off')

  useEffect(() => () => stream.current?.getTracks().forEach((track) => track.stop()), [])

  async function turnOn() {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      if (video.current) video.current.srcObject = stream.current
      setState('on')
    } catch {
      setState('blocked')
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-panel">
        <video ref={video} autoPlay muted playsInline className={`size-full -scale-x-100 object-cover ${state === 'on' ? '' : 'hidden'}`} />
        {state === 'on' && (
          // A guide for where your face should sit in the frame.
          <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 h-3/5 w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed border-white/60" />
        )}
        {state !== 'on' && (
          <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
            <Video size={22} className="text-muted" />
            {state === 'blocked' ? (
              <p className="text-sm text-muted">Camera access was blocked. That's fine: the camera is optional.</p>
            ) : (
              <button type="button" onClick={turnOn} className={secondaryButton}>Turn on camera</button>
            )}
          </div>
        )}
      </div>
      <p className="text-[13px] text-muted">Optional. Used to measure whether you are facing the screen and in frame, right here in your browser.</p>
    </div>
  )
}
