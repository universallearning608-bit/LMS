import { useEffect, useRef, useState } from 'react'

/** A row of cards that swipes on its own on small screens. A finger on it pauses it.
    `query` says which screens move; put `props` on the row, whose children are the cards. */
export default function useAutoSwipe(count, { query, every = 2500, rest = 4000 }) {
  const track = useRef(null)
  const [active, setActive] = useState(0)
  const index = useRef(0)
  const holdUntil = useRef(0)

  const show = (i) => {
    const box = track.current
    const el = box.children[i]
    box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
  }

  // a card fades and shrinks a little as it leaves the centre
  const onScroll = () => {
    const { scrollLeft, clientWidth, children } = track.current
    let nearest = 0
    let best = Infinity
    Array.from(children).forEach((el, i) => {
      const off = Math.abs(el.offsetLeft + el.offsetWidth / 2 - scrollLeft - clientWidth / 2)
      const away = Math.min(1, off / el.offsetWidth)
      el.style.opacity = 1 - away * 0.85
      el.style.transform = `scale(${1 - away * 0.06})`
      if (off < best) [best, nearest] = [off, i]
    })
    index.current = nearest
    setActive(nearest)
  }

  useEffect(() => {
    const small = window.matchMedia(query)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0.4 })
    seen.observe(track.current)
    const timer = setInterval(() => {
      if (small.matches && !still.matches && visible && Date.now() > holdUntil.current) show((index.current + 1) % count)
    }, every)
    // the fade is only for the swiping row, so clear it when the screen grows into the grid
    const reset = () => !small.matches && Array.from(track.current.children).forEach((el) => el.removeAttribute('style'))
    small.addEventListener('change', reset)
    return () => {
      clearInterval(timer)
      seen.disconnect()
      small.removeEventListener('change', reset)
    }
  }, [count, every, query])

  const hold = () => (holdUntil.current = Infinity)
  const release = () => (holdUntil.current = Date.now() + rest)
  const pick = (i) => {
    release()
    show(i)
  }
  return { active, pick, props: { ref: track, onScroll, onTouchStart: hold, onTouchEnd: release, onTouchCancel: release } }
}
