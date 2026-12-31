import Scene, { washes } from './scenes'

const glow = 'absolute aspect-square rounded-full'
const dots = 'absolute inset-0 bg-size-[26px_26px]'
const places = [
  '-top-[25vw] -left-[12vw] w-[70vw]',
  '-top-[18vw] -right-[18vw] w-[65vw]',
  '-bottom-[30vw] left-[20vw] w-[68vw]',
]

/* The background behind every student page: colour and a scene that belong to that page.
   Decorative only and still; it is as tall as the page, so it scrolls with the content. */
export default function Backdrop({ page }) {
  if (['', '/courses', '/course-gallery', '/diary', '/live-classes', '/timetable', '/announcements', '/assignments', '/exams', '/attendance', '/results', '/messages', '/fees', '/profile', '/discussions'].includes(page)) return null // working views: kept plain
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden print:hidden">
      {(washes[page] ?? washes['']).map((colour, i) => (
        <div key={places[i]} className={`${glow} ${places[i]}`} style={{ background: `radial-gradient(closest-side, ${colour}, transparent)` }} />
      ))}

      <div className={`${dots} bg-[radial-gradient(rgb(21_22_26/0.11)_1px,transparent_1.5px)]`} />

      <Scene page={page} />
    </div>
  )
}
