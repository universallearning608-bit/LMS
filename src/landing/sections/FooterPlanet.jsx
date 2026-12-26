import { useEffect, useRef } from 'react'
import land from './land.json'

/*
 * Brings the footer's curve to life: continents turning slowly under it, lights that blink on the land,
 * and a glint that travels along the rim. The sphere matches the CSS circle in Footer.jsx.
 */
const RAD = Math.PI / 180
const TOP = 16 // where the curve starts (top-4)
const TILT = -8 * RAD // tips the northern continents into view
// each map dot plus three neighbours, so the land still reads at this size
const DOTS = []
for (let i = 0; i < land.length; i += 2) {
  const lat = land[i] / 10
  const lon = land[i + 1] / 10
  const step = 1.05 / Math.max(0.25, Math.cos(lat * RAD))
  for (const [dLat, dLon] of [[0, 0], [1.05, 0], [0, step], [1.05, step]]) {
    DOTS.push([Math.sin((lat + dLat) * RAD), Math.cos((lat + dLat) * RAD), (lon + dLon) * RAD, DOTS.length % 89 === 0])
  }
}

export default function FooterPlanet() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -999, y: -999 }
    let width = 0
    let height = 0
    let frame = 0

    const draw = (time = 0) => {
      const R = Math.max(width * 1.85, 1200) / 2
      const cx = width / 2
      const cy = TOP + R
      const spin = (time / 1000) * 2.2 * RAD - 20 * RAD
      const sinT = Math.sin(TILT)
      const cosT = Math.cos(TILT)
      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < DOTS.length; i++) {
        const [sinLat, cosLat, lon, city] = DOTS[i]
        const x = cx + R * cosLat * Math.sin(lon + spin)
        if (x < -4 || x > width + 4) continue
        const depth = cosLat * Math.cos(lon + spin)
        if (depth * cosT + sinLat * sinT <= 0) continue
        const y = cy - R * (sinLat * cosT - depth * sinT)
        if (y > height) continue

        const fade = 1 - (y - TOP) / (height - TOP) // quieter lower down, behind the text
        const near = Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 150)
        if (city) {
          const blink = still ? 0.6 : 0.5 + 0.5 * Math.sin(time / 700 + i)
          ctx.fillStyle = `rgba(233,255,246,${fade * (0.25 + blink * 0.65)})`
        } else {
          ctx.fillStyle = `rgba(111,240,189,${Math.min(0.85, fade * 0.62 + near * 0.6)})`
        }
        const size = (city ? 3 : 2.1) + near * 1.6
        ctx.fillRect(x - size / 2, y - size / 2, size, size)
      }

      // the glint on the rim, running left to right
      const reach = Math.asin(Math.min(1, (width / 2 + 80) / R))
      const at = still ? 0 : -reach + ((time / 7000) % 1) * reach * 2
      for (let k = 0; k < 24; k++) {
        const a = at - k * 0.01 - Math.PI / 2
        ctx.strokeStyle = `rgba(233,255,246,${0.95 * (1 - k / 24)})`
        ctx.lineWidth = 3.5 * (1 - k / 32)
        ctx.shadowColor = '#6ff0bd'
        ctx.shadowBlur = k < 3 ? 18 : 0
        ctx.beginPath()
        ctx.arc(cx, cy, R + 1, a - 0.011, a)
        ctx.stroke()
      }
      ctx.shadowBlur = 0
    }

    const loop = (time) => {
      draw(time)
      frame = requestAnimationFrame(loop)
    }
    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    })
    // animate only while on screen
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(loop)
    })
    const move = (event) => {
      const box = canvas.getBoundingClientRect()
      pointer.x = event.clientX - box.left
      pointer.y = event.clientY - box.top
    }
    resize.observe(canvas)
    visible.observe(canvas)
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      visible.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [])

  return <canvas ref={ref} className="absolute inset-x-0 top-0 h-[44rem] w-full" />
}
