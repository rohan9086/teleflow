import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react'

/**
 * CameraFeed — full-screen <video> element that displays the camera stream.
 *
 * The front camera is mirrored with CSS scaleX(-1) so the user sees a
 * mirror image (natural for self-recording). The recorded file is NOT
 * mirrored because we pull it straight from the MediaStream, not the video
 * element.
 */
const CameraFeed = forwardRef(function CameraFeed({ stream }, ref) {
  const localRef = useRef(null)

  useImperativeHandle(ref, () => localRef.current, [])

  useEffect(() => {
    const el = localRef.current
    if (!el) return
    if (stream) {
      el.srcObject = stream
      el.muted = true
      el.playsInline = true
      el.setAttribute('playsinline', 'true')
      el.setAttribute('webkit-playsinline', 'true')
      const p = el.play()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    } else {
      el.srcObject = null
    }
  }, [stream])

  return (
    <video
      ref={localRef}
      autoPlay
      playsInline
      muted
      className="absolute inset-0 w-full h-full object-cover"
      style={{ transform: 'scaleX(-1)' }}
    />
  )
})

export default CameraFeed
