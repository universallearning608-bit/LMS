import { useEffect, useRef } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import createEarth from './earthSphere'
import land from './land.json'

/* A turning globe drawn on canvas. It faces the active campus, can be dragged, and each pin can be picked. */
const RAD = Math.PI / 180
const vector = (lat, lon) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)]
const DOTS = Array.from({ length: land.length / 2 }, (_, i) => vector(land[i * 2] / 10, land[i * 2 + 1] / 10))

/* points along the great circle between two places, lifted off the surface */
function arc(a, b) {
  const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))
  return Array.from({ length: 49 }, (_, i) => {
    const t = i / 48
    const lift = 1 + Math.sin(Math.PI * t) * angle * 0.04
    const p = Math.sin((1 - t) * angle) / Math.sin(angle)
    const q = Math.sin(t * angle) / Math.sin(angle)
    return a.map((v, k) => (v * p + b[k] * q) * lift)
  })
}

export default function Globe({ places, active, onPick }) {
  const canvasRef = useRef(null)
  const inView = useInView(canvasRef)
  const reduced = useReducedMotion()
  const view = useRef({ lat: 14, lon: places[0].lon, dragLat: 0, dragLon: 0, drag: null, pins: [] })
  const activeRef = useRef(active)
  const redraw = useRef(() => {})

  useEffect(() => {
    activeRef.current = active
    view.current.dragLat = view.current.dragLon = 0 // turn back to the chosen campus
    redraw.current()
  }, [active])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let size = 0
    let frame = 0
    // phones get the photographed Earth; wider screens keep the dotted one
    const phone = window.matchMedia('(max-width: 767px)')
    let earth = null

    const draw = (time = 0) => {
      const state = view.current
      const index = activeRef.current
      const chosen = places[index]

      if (!state.drag) {
        const sway = reduced ? 0 : Math.sin(time / 2600) * 5
        const lon = chosen.lon + state.dragLon + sway
        const lat = Math.max(-25, Math.min(32, chosen.lat * 0.6)) + state.dragLat
        const ease = reduced ? 1 : 0.055
        state.lon += ((((lon - state.lon) % 360) + 540) % 360 - 180) * ease // the short way round
        state.lat += (lat - state.lat) * ease
      }

      const c = size / 2
      const R = size * 0.415
      const sinLon = Math.sin(state.lon * RAD), cosLon = Math.cos(state.lon * RAD)
      const sinLat = Math.sin(state.lat * RAD), cosLat = Math.cos(state.lat * RAD)
      const project = ([x, y, z]) => {
        const turned = x * cosLon - z * sinLon
        const depth = x * sinLon + z * cosLon
        const up = y * cosLat - depth * sinLat
        return [c + R * turned, c - R * up, y * sinLat + depth * cosLat]
      }
      const circle = (x, y, r) => {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
      }

      ctx.clearRect(0, 0, size, size)

      if (phone.matches && earth === null) earth = createEarth(() => draw()) ?? false
      const photo = phone.matches && earth && earth.paint(canvas.width, R / size, state.lat, state.lon)
      if (photo) ctx.drawImage(earth.canvas, 0, 0, size, size)

      // halo and sphere, until there is a photograph to show
      const halo = ctx.createRadialGradient(c, c, R * 0.96, c, c, size / 2)
      halo.addColorStop(0, 'rgba(79,195,154,0.3)')
      halo.addColorStop(1, 'rgba(79,195,154,0)')
      ctx.fillStyle = halo
      circle(c, c, size / 2)
      if (!photo) ctx.fill()
      const body = ctx.createRadialGradient(c - R * 0.4, c - R * 0.45, R * 0.1, c, c, R)
      body.addColorStop(0, '#23443c')
      body.addColorStop(0.6, '#15211f')
      body.addColorStop(1, '#101316')
      ctx.fillStyle = body
      circle(c, c, R)
      if (!photo) ctx.fill()

      // land, brighter towards the viewer
      const dot = Math.max(0.8, size * 0.0033)
      for (const point of photo ? [] : DOTS) {
        const [x, y, z] = project(point)
        if (z <= 0) continue
        ctx.fillStyle = `rgba(150,226,197,${0.14 + z * 0.55})`
        circle(x, y, dot * (0.6 + z * 0.4))
        ctx.fill()
      }

      // links from the chosen campus to the others
      const from = vector(chosen.lat, chosen.lon)
      places.forEach((place, i) => {
        if (i === index || project(vector(place.lat, place.lon))[2] <= 0) return // no links to the far side
        const path = arc(from, vector(place.lat, place.lon)).map(project)
        const shown = ([, , z]) => z > 0 // hide whatever has passed behind the globe
        ctx.lineWidth = 1.2
        ctx.strokeStyle = photo ? 'rgba(255,255,255,0.75)' : 'rgba(111,240,189,0.45)'
        ctx.beginPath()
        path.forEach((p, k) => (k && shown(p) && shown(path[k - 1]) ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])))
        ctx.stroke()
        const pulse = path[Math.floor(((time / 2400 + i * 0.23) % 1) * 48)]
        if (!reduced && shown(pulse)) {
          ctx.fillStyle = '#e9fff6'
          circle(pulse[0], pulse[1], 2)
          ctx.fill()
        }
      })

      // campuses
      state.pins = []
      places.forEach((place, i) => {
        const [x, y, z] = project(vector(place.lat, place.lon))
        if (z <= 0.08) return
        const on = i === index
        state.pins.push({ i, x, y })
        if (on) {
          for (const offset of reduced ? [0.4] : [0, 0.5]) {
            const t = reduced ? offset : (time / 2000 + offset) % 1
            ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - t)})`
            ctx.lineWidth = 1.4
            circle(x, y, 6 + t * 20)
            ctx.stroke()
          }
        }
        ctx.fillStyle = place.colour
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        circle(x, y, photo ? (on ? 5.5 : 3.5) : on ? 7 : 4.5)
        ctx.fill()
        ctx.stroke()

        // name tag
        ctx.font = `${on ? 600 : 500} ${on ? 13 : 11}px "Inter Variable", sans-serif`
        const w = ctx.measureText(place.city).width + 16
        const h = on ? 25 : 20
        const top = y - h - (on ? 14 : 10)
        ctx.fillStyle = on ? '#ffffff' : 'rgba(16,19,22,0.78)'
        ctx.beginPath()
        ctx.roundRect(x - w / 2, top, w, h, h / 2)
        ctx.fill()
        ctx.fillStyle = on ? '#15161a' : 'rgba(244,243,241,0.85)'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(place.city, x, top + h / 2 + 0.5)
      })
    }

    const loop = (time) => {
      draw(time)
      frame = requestAnimationFrame(loop)
    }
    redraw.current = () => reduced && draw()

    const resize = new ResizeObserver(() => {
      size = canvas.clientWidth
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = canvas.height = size * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    })
    resize.observe(canvas)

    if (inView && !reduced) frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
    }
  }, [places, inView, reduced])

  const nearest = (event) => {
    const box = canvasRef.current.getBoundingClientRect()
    return view.current.pins.find((p) => Math.hypot(p.x - (event.clientX - box.left), p.y - (event.clientY - box.top)) < 18)
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="mx-auto aspect-square w-full max-w-[34rem] cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={(e) => {
        view.current.drag = { x: e.clientX, y: e.clientY, moved: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const state = view.current
        const drag = state.drag
        if (!drag) return
        const dx = e.clientX - drag.x
        const dy = e.clientY - drag.y
        state.lon -= dx * 0.35
        state.lat = Math.max(-55, Math.min(55, state.lat + dy * 0.25))
        state.drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) }
        redraw.current()
      }}
      onPointerUp={(e) => {
        const state = view.current
        const pin = state.drag?.moved < 6 && nearest(e)
        const chosen = places[activeRef.current]
        // stay where it was left until another campus is chosen
        state.dragLon = state.lon - chosen.lon
        state.dragLat = state.lat - Math.max(-25, Math.min(32, chosen.lat * 0.6))
        state.drag = null
        if (pin) onPick(pin.i)
      }}
      onPointerCancel={() => (view.current.drag = null)}
    />
  )
}
