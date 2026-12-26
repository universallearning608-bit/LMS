import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

const CELL = 46 // grid spacing in px
const LIFE = 4200 // how long a square stays lit, ms
const REACH = 170 // radius of the cursor highlight, px

/**
 * A record sheet that fills itself in: squares light up and fade, and the ones under the
 * cursor brighten. Drawn on a canvas, paused off screen, still when motion is reduced.
 */
export default function LiveGrid({ className = '' }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const styles = getComputedStyle(canvas)
    const mint = styles.getPropertyValue('--color-mint').trim()
    const ink = styles.getPropertyValue('--color-ink').trim()
    let width = 0
    let height = 0
    let left = 0
    let lit = []
    let pointer = null
    let frame = 0
    let lastSpawn = 0
    let visible = true

    const square = (col, row, alpha) => {
      ctx.globalAlpha = alpha
      ctx.beginPath()
      const x = left + col * CELL + 4
      const y = row * CELL + 4
      if (ctx.roundRect) ctx.roundRect(x, y, CELL - 8, CELL - 8, 7)
      else ctx.rect(x, y, CELL - 8, CELL - 8)
      ctx.fill()
    }

    const spawn = (born) => {
      lit.push({
        col: Math.floor(Math.random() * Math.ceil(width / CELL)),
        row: Math.floor(Math.random() * Math.ceil(height / CELL)),
        born,
        peak: 0.12 + Math.random() * 0.3,
      })
    }

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height)

      ctx.globalAlpha = 0.07
      ctx.fillStyle = ink
      for (let x = left; x <= width; x += CELL) ctx.fillRect(x, 0, 1, height)
      for (let y = 0; y <= height; y += CELL) ctx.fillRect(0, y, width, 1)

      ctx.fillStyle = mint
      lit = lit.filter((cell) => now - cell.born < LIFE)
      lit.forEach((cell) => square(cell.col, cell.row, cell.peak * Math.max(0, Math.sin((Math.PI * (now - cell.born)) / LIFE))))

      if (pointer) {
        for (let col = Math.floor((pointer.x - left - REACH) / CELL); col <= (pointer.x - left + REACH) / CELL; col++) {
          for (let row = Math.floor((pointer.y - REACH) / CELL); row <= (pointer.y + REACH) / CELL; row++) {
            const distance = Math.hypot(left + (col + 0.5) * CELL - pointer.x, (row + 0.5) * CELL - pointer.y)
            if (distance < REACH) square(col, row, 0.22 * (1 - distance / REACH))
          }
        }
      }
      ctx.globalAlpha = 1
    }

    const tick = (now) => {
      // bigger areas light up more often, so the density looks the same on every screen
      const gap = 62000 / Math.max(1, (width / CELL) * (height / CELL))
      if (now - lastSpawn > gap) {
        spawn(now)
        lastSpawn = now
      }
      draw(now)
      frame = visible ? requestAnimationFrame(tick) : 0
    }

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      left = ((width % CELL) - CELL) / 2
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      lit = []
      const now = performance.now()
      for (let i = 0; i < 36; i++) spawn(now - Math.random() * LIFE)
      draw(now)
    }

    const move = (event) => {
      const box = canvas.getBoundingClientRect()
      pointer = event.pointerType === 'mouse' ? { x: event.clientX - box.left, y: event.clientY - box.top } : null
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
