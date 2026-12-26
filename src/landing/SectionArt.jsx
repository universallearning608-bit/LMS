import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

/**
 * Moving line drawings behind the white sections. Each one pictures what its section says:
 *   register: a class register being marked, column by column
 *   flow:     records from across the campus running into one place
 *   traces:   attendance trends, with a dip picked out early
 *   iso:      the floor plan the stacked discs stand on
 *   climb:    a floor grid bending away, with results rising up it
 *   levels:   activity across the term, standing behind the dashboard (for a dark surface)
 * Drawn on a canvas, paused off screen, still when motion is reduced.
 */
const rgba = (rgb, a) => `rgba(${rgb},${a})`
const DEEP = '46,140,108' // mint-deep, darkened to hold up on white
const MINT = '79,195,154'
const TEAL = '74,148,160'
const AMBER = '201,154,74'
const REACH = 160 // radius of the cursor's effect, px

/* repeatable "random", so a drawing does not reshuffle on resize */
const noise = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}
const near = (pointer, x, y) => (pointer ? Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / REACH) : 0)

function register(ctx, { w, h, t, pointer }) {
  const gap = 26
  const travel = w + h * 0.5 + 240
  // three roll-call fronts, evenly spaced, so one is always crossing the screen
  const fronts = [0, 1, 2].map((k) => ((t / 6500 + k / 3) % 1) * travel - 60)
  for (let x = gap / 2, col = 0; x < w; x += gap, col++) {
    for (let y = gap / 2, row = 0; y < h; y += gap, row++) {
      const id = col * 31 + row
      let wave = 0
      for (const front of fronts) {
        const behind = front - (x + (h - y) * 0.5)
        if (behind > 0) wave = Math.max(wave, 1 - behind / 260)
      }
      // and single marks being made here and there between the fronts
      const turn = (t / 3200 + noise(id + 2)) % 1
      const own = noise(id + 5) > 0.86 && turn < 0.45 ? Math.sin((turn / 0.45) * Math.PI) : 0
      const lift = Math.max(wave, own, near(pointer, x, y))
      const absent = noise(id) > 0.94
      const colour = absent && lift > 0.05 ? AMBER : DEEP
      ctx.fillStyle = ctx.strokeStyle = rgba(colour, 0.2 + lift * 0.7)
      if (lift > 0.35 && !absent) {
        // marked present: the dot becomes a tick
        ctx.lineWidth = 1.7
        ctx.beginPath()
        ctx.moveTo(x - 3.5, y)
        ctx.lineTo(x - 1, y + 2.5)
        ctx.lineTo(x + 4, y - 3)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.arc(x, y, 1.2 + lift * 1.7, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
}

const bezier = (p, u) => {
  const v = 1 - u
  return [0, 1].map((k) => v * v * v * p[0][k] + 3 * v * v * u * p[1][k] + 3 * v * u * u * p[2][k] + u * u * u * p[3][k])
}

function flow(ctx, { w, h, t, pointer }) {
  const join = Math.min(h * 0.34, 420) // lines meet just above the cards
  const lanes = 9
  for (const side of [-1, 1]) {
    for (let i = 0; i < lanes; i++) {
      const id = i + (side > 0 ? lanes : 0)
      const x0 = side < 0 ? -20 : w + 20
      const y0 = 30 + i * ((join + 120) / lanes) + noise(id) * 24
      const sway = Math.sin(t / 3400 + id) * 9
      const path = [[x0, y0], [w / 2 + side * w * 0.3, y0 + sway], [w / 2 + side * w * 0.2, join + (i - 4) * 3], [w / 2, join]]
      ctx.lineWidth = 1
      ctx.strokeStyle = rgba(i % 3 ? DEEP : TEAL, 0.17)
      ctx.beginPath()
      ctx.moveTo(...path[0])
      ctx.bezierCurveTo(...path[1], ...path[2], ...path[3])
      ctx.stroke()

      // one record travelling in, drawn as a tapering tail
      const head = (t / (5200 + noise(id + 3) * 3800) + noise(id + 7)) % 1
      for (let s = 0; s < 14; s++) {
        const u = head - s * 0.007
        if (u < 0) break
        const [x, y] = bezier(path, u)
        const fade = (1 - s / 14) * (1 - Math.max(0, head - 0.82) / 0.18)
        ctx.fillStyle = rgba(i % 3 ? DEEP : TEAL, fade * (0.75 + near(pointer, x, y) * 0.25))
        ctx.beginPath()
        ctx.arc(x, y, 2.2 * (1 - s / 20) + near(pointer, x, y) * 2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
}

function traces(ctx, { w, h, t, pointer }) {
  const rows = Math.max(5, Math.round(h / 135))
  const step = 26
  for (let r = 0; r < rows; r++) {
    const base = ((r + 0.6) / rows) * h
    const drift = t * (0.009 + noise(r) * 0.006)
    const first = Math.floor(drift / step)
    const points = []
    for (let i = first - 1; (i - first) * step < w + step * 2; i++) {
      const x = i * step - drift
      const wander = Math.sin(i * 0.23 + r * 2) * 13 + Math.sin(i * 0.61 + r) * 6 + (noise(i * 7 + r) - 0.5) * 7
      // now and then a run of days falls away
      const slump = (i + r * 17) % 47
      const dip = slump < 8 ? Math.sin((Math.PI * slump) / 8) * 30 : 0
      points.push({ x, y: base + wander + dip, dip, low: slump === 4 })
    }
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]
      const b = points[i]
      const hover = near(pointer, b.x, b.y)
      const flagged = b.dip > 8
      ctx.strokeStyle = rgba(flagged ? AMBER : DEEP, (flagged ? 0.7 : 0.19) + hover * 0.45)
      ctx.lineWidth = flagged ? 1.6 : 1
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
    for (const p of points.filter((q) => q.low)) {
      const pulse = (t / 1900 + r * 0.3) % 1
      ctx.fillStyle = rgba(AMBER, 0.95)
      ctx.beginPath()
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = rgba(AMBER, 0.55 * (1 - pulse))
      ctx.beginPath()
      ctx.arc(p.x, p.y, 4 + pulse * 13, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
}

function iso(ctx, { w, h, t, pointer }) {
  const tw = 96 // tile width; the height follows from the 30 degree angle of the discs
  const th = tw * 0.577
  const cx = w / 2
  ctx.lineWidth = 1
  ctx.strokeStyle = rgba(DEEP, 0.12)
  const span = Math.ceil((w + h * 2) / tw) + 2
  for (let i = -span; i <= span; i++) {
    for (const slope of [0.577, -0.577]) {
      ctx.beginPath()
      ctx.moveTo(0, i * th + slope * -cx)
      ctx.lineTo(w, i * th + slope * (w - cx))
      ctx.stroke()
    }
  }

  // tiles lift out of the floor in turn, and under the cursor
  const cols = Math.ceil(w / tw / 2) + 1
  for (let c = -cols; c <= cols; c++) {
    for (let r = 0; r * (th / 2) < h; r++) {
      const x = cx + c * tw + (r % 2 ? tw / 2 : 0)
      const y = r * (th / 2)
      const id = c * 53 + r * 11
      const turn = (t / 6000 + noise(id)) % 1
      const own = noise(id + 1) > 0.86 && turn < 0.5 ? Math.sin(turn * 2 * Math.PI) : 0
      const lift = Math.max(own, near(pointer, x, y))
      if (lift < 0.03) continue
      const top = y - lift * 9
      const diamond = (dy) => {
        ctx.beginPath()
        ctx.moveTo(x, dy - th / 2)
        ctx.lineTo(x + tw / 2, dy)
        ctx.lineTo(x, dy + th / 2)
        ctx.lineTo(x - tw / 2, dy)
        ctx.closePath()
      }
      ctx.fillStyle = rgba(DEEP, lift * 0.12)
      diamond(y)
      ctx.fill()
      ctx.fillStyle = rgba(MINT, lift * 0.22)
      ctx.strokeStyle = rgba(DEEP, lift * 0.55)
      diamond(top)
      ctx.fill()
      ctx.stroke()
    }
  }
}

/* the grid is laid out on a 1200 x 700 sheet and stretched to fit */
function climb(ctx, { w, h, t, pointer }) {
  const sx = w / 1200
  const sy = h / 700
  const upright = (i) => {
    const x = i * 75
    return [[x, 0], [x, 380], [600 + (x - 600) * 1.7, 700]].map(([px, py]) => [px * sx, py * sy])
  }
  const point = ([a, b, c], u) => [0, 1].map((k) => (1 - u) * (1 - u) * a[k] + 2 * (1 - u) * u * b[k] + u * u * c[k])

  ctx.lineWidth = 1
  ctx.strokeStyle = rgba('21,22,26', 0.075)
  for (let i = 0; i < 17; i++) {
    const [a, b, c] = upright(i)
    ctx.beginPath()
    ctx.moveTo(...a)
    ctx.quadraticCurveTo(...b, ...c)
    ctx.stroke()
  }
  for (const y of [80, 160, 240, 320, 400, 480, 570]) {
    ctx.beginPath()
    ctx.moveTo(0, y * sy)
    ctx.quadraticCurveTo(w / 2, (y - 26) * sy, w, y * sy)
    ctx.stroke()
  }

  for (let i = 0; i < 17; i++) {
    const path = upright(i)
    // each line sends a pulse from the near edge towards the horizon
    const head = 1 - ((t / (4200 + noise(i) * 3600) + noise(i + 5)) % 1.6)
    for (let s = 0; s < 22; s++) {
      const u = head + s * 0.008
      if (u < 0 || u > 1) continue
      const [x, y] = point(path, u)
      const [nx, ny] = point(path, Math.min(1, u + 0.009))
      ctx.strokeStyle = rgba(DEEP, (1 - s / 22) * 0.8)
      ctx.lineWidth = 2.4 * (1 - s / 30)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(nx, ny)
      ctx.stroke()
    }
    if (!pointer) continue
    for (let u = 0; u <= 1; u += 0.025) {
      const [x, y] = point(path, u)
      const hover = near(pointer, x, y)
      if (!hover) continue
      ctx.fillStyle = rgba(DEEP, hover * 0.6)
      ctx.beginPath()
      ctx.arc(x, y, 1 + hover * 1.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function levels(ctx, { w, h, t, pointer }) {
  const gap = 14
  const glow = '111,240,189'
  for (let x = gap / 2, i = 0; x < w; x += gap, i++) {
    ctx.fillStyle = rgba('255,255,255', i % 4 ? 0.035 : 0.08)
    ctx.fillRect(x, 0, 1, h)

    // two slow swells and a little unevenness, so it reads as a record and not as an equaliser
    const swell = Math.sin(i * 0.11 - t / 2600) * 0.5 + Math.sin(i * 0.047 + t / 4100) * 0.5
    let height = h * (0.3 + swell * 0.17 + (noise(i) - 0.5) * 0.09)
    const hover = pointer ? Math.max(0, 1 - Math.abs(x - pointer.x) / 110) * (pointer.y > 0 && pointer.y < h ? 1 : 0) : 0
    height += hover * h * 0.16

    const fade = ctx.createLinearGradient(0, h - height, 0, h)
    fade.addColorStop(0, rgba(glow, 0.5 + hover * 0.4))
    fade.addColorStop(1, rgba(glow, 0))
    ctx.fillStyle = fade
    ctx.fillRect(x - 0.5, h - height, 2, height)
    ctx.fillStyle = rgba(glow, 0.75 + hover * 0.25)
    ctx.fillRect(x - 1.5, h - height - 2, 4, 2)
  }
}

/* rings of records around the centre button, with a slow wave carrying outwards (for a dark surface) */
function orbit(ctx, { w, h, t, pointer }) {
  const cx = w / 2
  const cy = h * 0.537 // where the wires meet: 440 of 820
  const glow = '164,246,214'
  const inner = w * 0.085
  const reach = Math.hypot(w / 2, h * 0.55)
  const step = 30
  for (let r = inner, ring = 0; r < reach; r += step, ring++) {
    // every fourth ring is ruled, the rest are dotted
    if (ring % 4 === 3) {
      ctx.strokeStyle = rgba('255,255,255', 0.07)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
      continue
    }
    const count = Math.floor((Math.PI * 2 * r) / 24)
    const turn = t / 90000 * (ring % 2 ? 1 : -1)
    const phase = (((r - inner) / 420 - t / 4200) % 1 + 1) % 1
    const wave = Math.max(0, 1 - phase / 0.3)
    const fade = 1 - (r / reach) * 0.55
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + turn
      const x = cx + Math.cos(angle) * r
      const y = cy + Math.sin(angle) * r
      if (x < 0 || x > w || y < 0 || y > h) continue
      const lift = Math.max(wave * fade, near(pointer, x, y))
      ctx.fillStyle = rgba(glow, 0.13 * fade + lift * 0.6)
      ctx.beginPath()
      ctx.arc(x, y, 1 + lift * 1.3, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

const drawings = { register, flow, traces, iso, climb, levels, orbit }

/* where each drawing fades, so it never competes with the words */
const masks = {
  register: 'radial-gradient(34% 40% at 22% 55%, rgb(0 0 0 / 0.12) 68%, black 100%)',
  flow: 'radial-gradient(420px 250px at 50% 250px, rgb(0 0 0 / 0.08) 65%, black 100%)',
  traces: 'linear-gradient(180deg, transparent, black 22%, black 85%, transparent), radial-gradient(45% 40% at 50% 55%, rgb(0 0 0 / 0.3) 45%, black 100%)',
  climb: 'linear-gradient(transparent, black 30%, black 70%, transparent)',
  levels: 'linear-gradient(transparent, black 35%)',
  orbit: 'linear-gradient(transparent 6%, rgb(0 0 0 / 0.3) 32%, black 55%)',
  iso: 'radial-gradient(65% 46% at 50% 72%, black 30%, transparent 100%)',
}

export default function SectionArt({ variant }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let w = 0
    let h = 0
    let pointer = null
    let frame = 0
    let visible = false

    const draw = (t) => {
      ctx.clearRect(0, 0, w, h)
      drawings[variant](ctx, { w, h, t, pointer })
    }
    const tick = (t) => {
      draw(t)
      frame = visible ? requestAnimationFrame(tick) : 0
    }
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * ratio
      canvas.height = h * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw(reduced ? 4000 : performance.now())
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
  }, [variant, reduced])

  const mask = masks[variant]
  const style = { maskImage: mask, maskComposite: variant === 'traces' ? 'intersect' : undefined }
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" style={style} />
}
