import { useEffect, useRef, useState } from 'react'
import { m, useInView, useReducedMotion } from 'framer-motion'
import Globe from './Globe'

/*
 * One college group, many campuses: what each campus sets for itself.
 * The campuses are examples, not real customers.
 */
const KIND = { 'Main campus': '#c58a2c', Branch: '#2e8c6c', Online: '#4a94a0' }

const CAMPUSES = [
  { city: 'Chennai', lat: 13.1, lon: 80.3, who: 'Engineering college', when: 'Main campus', what: 'Creates the other campuses and decides which settings they may change.', own: 'Departments, programmes and admin accounts' },
  { city: 'Dubai', lat: 25.2, lon: 55.3, who: 'Business school', when: 'Branch', what: 'Runs trimesters while the main campus runs semesters.', own: 'Academic calendar and holidays' },
  { city: 'Singapore', lat: 1.35, lon: 103.8, who: 'Polytechnic', when: 'Branch', what: 'Awards GPA instead of letter grades.', own: 'Grading scheme and pass mark' },
  { city: 'London', lat: 51.5, lon: -0.1, who: 'Law school', when: 'Branch', what: 'Each school head manages only their own staff and students.', own: 'Who can see and change what' },
  { city: 'Nairobi', lat: -1.3, lon: 36.8, who: 'Nursing college', when: 'Branch', what: 'Splits each year into small groups for clinical postings.', own: 'Batches, groups and venues' },
  { city: 'Toronto', lat: 43.7, lon: -79.4, who: 'Distance learning centre', when: 'Online', what: 'Teaches working adults who join from different time zones.', own: 'Recorded lectures and evening hours' },
].map((campus) => ({ ...campus, colour: KIND[campus.when] }))

export default function EarlyGlobe() {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.3 })
  const reduced = useReducedMotion()
  const [active, setActive] = useState(0)
  const [held, setHeld] = useState(false)
  const campus = CAMPUSES[active]

  // steps through the campuses until someone takes over
  useEffect(() => {
    if (held || reduced || !inView) return
    const timer = setInterval(() => setActive((i) => (i + 1) % CAMPUSES.length), 3800)
    return () => clearInterval(timer)
  }, [held, reduced, inView])

  const hold = {
    onPointerEnter: () => setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: () => setHeld(true),
    onBlur: () => setHeld(false),
  }

  return (
    <div ref={ref} {...hold} className="mx-auto grid max-w-6xl gap-4 text-left md:grid-cols-2 xl:grid-cols-[16rem_1fr_16rem] xl:items-center xl:gap-8">
      <div className="max-md:order-2">
        <p className="mb-2 flex items-baseline justify-between px-1 text-sm font-semibold">
          Every campus, one system<span className="text-xs font-normal text-night/45">Examples</span>
        </p>
        <ul className="overflow-hidden rounded-2xl border border-night/8 bg-white">
          {CAMPUSES.map(({ city, who, when }, i) => (
            <li key={city} className="border-b border-night/6 last:border-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                aria-pressed={active === i}
                className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors focus-visible:-outline-offset-2 focus-visible:outline-mint-deep ${active === i ? 'bg-night text-ink' : 'hover:bg-night/4'}`}
              >
                <span className="size-2 shrink-0 rounded-full" style={{ background: KIND[when] }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{city}</span>
                  <span className={`block text-xs ${active === i ? 'text-ink/55' : 'text-night/50'}`}>{who}</span>
                </span>
                <span className={`text-xs whitespace-nowrap ${active === i ? 'text-ink/70' : 'text-night/55'}`}>{when}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="min-w-0 max-xl:order-first md:max-xl:col-span-2">
        <Globe places={CAMPUSES} active={active} onPick={setActive} />
        <p className="text-center text-xs text-night/45">Drag to turn the globe</p>
      </div>

      <div className="rounded-2xl bg-night p-5 text-ink max-md:order-1 xl:min-h-[17.5rem]" aria-live={held ? 'polite' : 'off'}>
        <m.div key={active} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <p className="flex items-center gap-2 text-xs text-ink/60">
            <span className="size-2 rounded-full" style={{ background: campus.colour }} />
            {campus.city}, {campus.when.toLowerCase()}
          </p>
          <p className="mt-2 text-lg font-semibold tracking-tight">{campus.who}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">{campus.what}</p>
          <p className="mt-4 border-t border-ink/12 pt-4 text-xs text-ink/50">Set by this campus</p>
          <p className="mt-1 text-sm leading-relaxed">{campus.own}</p>
        </m.div>
      </div>
    </div>
  )
}
