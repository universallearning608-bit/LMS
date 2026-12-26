import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

const PAGES = 24 // resting pages on each side of the spine
const TURN = 5200 // one page turn, ms
const bezier = (p, t) => {
  const u = 1 - t
  return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k])
}

/**
 * An open book drawn in light: pages fan out from a spine behind the cards, sheets keep
 * turning, and points of light run along the pages. Canvas, paused off screen, still
 * when motion is reduced.
 */
export default function OpenBook({ className = '' }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const styles = getComputedStyle(canvas)
    const colour = (name) => styles.getPropertyValue(name).trim()
    const mint = colour('--color-mint')
    const aqua = colour('--color-aqua')
    const gold = colour('--color-rotation-1')
    const clear = 'transparent'

    let width = 0
    let height = 0
    let view = 0 // height of the first screen, which the book is composed for
    let target = 0
    let lean = 0
    let frame = 0
    let visible = true

    const pulses = Array.from({ length: 22 }, (_, i) => ({
      side: i % 2 ? 1 : -1,
      page: (i * 7) % PAGES,
      offset: Math.random(),
      speed: 1 / (4200 + Math.random() * 3800),
      tone: i % 7 === 0 ? gold : aqua,
    }))
    const motes = Array.from({ length: 46 }, () => ({
      x: Math.random() - 0.5,
      offset: Math.random(),
      speed: 1 / (9000 + Math.random() * 9000),
      size: 2 + Math.random() * 4,
    }))

    // control points of one page: e is 0 for the lowest page, 1 for the most lifted
    const page = (side, e, now) => {
      const cx = width / 2 + lean * 10
      const spine = view * 0.98
      const reach = width * 0.58
      const breathe = reduced ? 0 : Math.sin(now / 2600 + e * 5 + side) * 0.018
      const lift = view * (0.07 + Math.pow(e, 1.15) * 0.8 + breathe)
      return [
        [cx, spine],
        [cx + side * reach * 0.03, spine - lift * 0.66],
        [cx + side * reach * (0.46 - 0.16 * e) + lean * 18 * e, spine - lift * 1.14],
        [cx + side * reach * (1.04 - 0.2 * e) + lean * 34 * e, spine - lift * 0.8],
      ]
    }

    const trace = (p) => {
      ctx.moveTo(...p[0])
      ctx.bezierCurveTo(...p[1], ...p[2], ...p[3])
    }

    const fade = (x, y, radius, stops) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
      stops.forEach(([at, c]) => g.addColorStop(at, c))
      return g
    }

    const turning = (t, now, strength) => {
      const ease = t * t * (3 - 2 * t)
      const swing = Math.cos(Math.PI * ease) // +1 lies right, -1 lies left
      const rise = Math.sin(Math.PI * ease)
      const flip = (p) => p.map(([x, y], i) => [width / 2 + (x - width / 2) * swing, y - rise * view * 0.055 * i])
      const top = flip(page(1, 0.62, now))
      const under = flip(page(1, 0.3, now))
      const edge = Math.min(1, Math.min(t, 1 - t) * 6) * strength

      ctx.beginPath()
      trace(top)
      ctx.lineTo(...under[3])
      ctx.bezierCurveTo(...under[2], ...under[1], ...under[0])
      ctx.globalAlpha = 0.32 * edge
      ctx.fillStyle = fade(width / 2, view, width * 0.55, [[0, mint], [0.55, mint], [1, clear]])
      ctx.fill()

      ctx.beginPath()
      trace(top)
      ctx.globalAlpha = edge
      ctx.lineWidth = 1.6
      ctx.strokeStyle = fade(width / 2, view, width * 0.62, [[0, aqua], [0.7, mint], [1, clear]])
      ctx.stroke()
    }

    const draw = (now) => {
      lean += (target - lean) * 0.04
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, width, height)
      const cx = width / 2 + lean * 10
      const spine = view * 0.98

      // light pooled in the gutter of the book
      ctx.globalAlpha = 0.42
      ctx.fillStyle = fade(cx, spine, view * 0.75, [[0, mint], [0.35, 'rgba(79,195,154,0.28)'], [1, clear]])
      ctx.fillRect(0, 0, width, height)

      ctx.globalCompositeOperation = 'lighter'
      const ink = fade(cx, spine, width * 0.66, [[0, aqua], [0.45, mint], [1, 'rgba(79,195,154,0.05)']])
      ctx.strokeStyle = ink
      for (const side of [-1, 1]) {
        for (let i = 0; i < PAGES; i++) {
          const e = i / (PAGES - 1)
          ctx.beginPath()
          trace(page(side, e, now))
          ctx.lineWidth = i % 6 === 0 ? 1.6 : 0.9
          ctx.globalAlpha = (i % 6 === 0 ? 0.78 : 0.4) * (1 - e * 0.5)
          ctx.stroke()
        }
      }

      if (reduced) turning(0.3, now, 1)
      else {
        turning((now % TURN) / TURN, now, 1)
        turning(((now + TURN / 2) % TURN) / TURN, now, 0.6)
      }

      for (const pulse of pulses) {
        const t = (pulse.offset + (reduced ? 0 : now * pulse.speed)) % 1
        const p = page(pulse.side, pulse.page / (PAGES - 1), now)
        const glow = Math.sin(Math.PI * t)
        ctx.fillStyle = pulse.tone
        for (let k = 0; k < 9; k++) {
          const [x, y] = bezier(p, Math.max(0, t - k * 0.008))
          ctx.globalAlpha = glow * 0.9 * (1 - k / 9)
          ctx.beginPath()
          ctx.arc(x, y, 2.2 - k * 0.18, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // small tiles lifting off the pages
      ctx.fillStyle = mint
      for (const mote of motes) {
        const t = (mote.offset + (reduced ? 0 : now * mote.speed)) % 1
        const x = cx + mote.x * width * (0.35 + t * 0.6)
        const y = spine - t * view * 0.9
        ctx.globalAlpha = Math.sin(Math.PI * t) * 0.45
        ctx.fillRect(x, y, mote.size, mote.size)
      }

      // keep the headline and paragraph on a calm patch
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 1
      ctx.save()
      ctx.translate(width / 2, view * 0.45)
      ctx.scale(Math.min(width * 0.56, 660), view * 0.36)
      ctx.fillStyle = fade(0, 0, 1, [[0, 'rgba(0,0,0,0.92)'], [0.55, 'rgba(0,0,0,0.72)'], [1, 'rgba(0,0,0,0)']])
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
      ctx.globalCompositeOperation = 'source-over'
    }

    const tick = (now) => {
      draw(now)
      frame = visible ? requestAnimationFrame(tick) : 0
    }

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      view = Math.min(height, Math.max(window.innerHeight, 640))
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw(performance.now())
    }

    const move = (event) => {
      if (event.pointerType === 'mouse') target = (event.clientX / window.innerWidth) * 2 - 1
    }

    const sizes = new ResizeObserver(resize)
    sizes.observe(canvas)
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame && !reduced) frame = requestAnimationFrame(tick)
    })
    onScreen.observe(canvas)
    if (!reduced) window.addEventListener('pointermove', move, { passive: true })

    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      onScreen.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [reduced])

  return <canvas ref={ref} aria-hidden className={`absolute inset-0 size-full ${className}`} />
}
