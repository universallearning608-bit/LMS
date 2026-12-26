import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { GraduationCap, Presentation, ShieldCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import DashboardPreview from './DashboardPreview'

const roles = [
  { id: 'Student', label: 'Student view', Icon: GraduationCap },
  { id: 'Teacher', label: 'Teacher view', Icon: Presentation },
  { id: 'Admin', label: 'Admin view', Icon: ShieldCheck },
]

/** The light "second screen": title, role switcher and the product itself. */
export default function InAction() {
  const [role, setRole] = useState('Student')
  const stage = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'start 0.25'] })
  const y = useTransform(scrollYProgress, [0, 1], [70, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1])

  return (
    <section id="action" className="scroll-mt-20 rounded-b-[40px] bg-ink px-4 pt-20 pb-20 text-night sm:pt-28 sm:pb-24">
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.15] tracking-[-0.01em] text-balance">
          See{' '}
          <span className="-rotate-6 mx-1 inline-grid size-[0.95em] place-items-center rounded-[0.24em] bg-mint-deep align-[-0.12em] ring-[0.09em] ring-mint/30">
            <svg viewBox="0 0 32 32" className="size-[0.68em]" aria-hidden>
              <path d="M5 21a11 11 0 0 1 22 0z" fill="white" />
              <rect x="5" y="23.5" width="22" height="3" rx="1.5" fill="white" />
            </svg>
          </span>{' '}
          Learnivora in action
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-night/65 text-balance">
          Follow one unit quiz from three seats: the student who takes it, the teacher who marks it and the administrator who reports on it.
        </p>

        <div role="group" aria-label="Choose a view" className="mx-auto mt-10 inline-flex max-w-full justify-center gap-1 rounded-full bg-night/6 p-1.5 sm:gap-2 sm:p-2">
          {roles.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={role === id}
              onClick={() => setRole(id)}
              className={`rounded-full px-2.5 py-3 text-xs font-semibold whitespace-nowrap min-[380px]:px-3.5 min-[380px]:text-sm transition duration-200 ease-out focus-visible:outline-2 focus-visible:outline-night sm:px-7 ${role === id ? 'bg-white text-night shadow-[0_2px_12px_rgb(21_22_26/0.08)]' : 'text-night/50 hover:text-night'}`}
            >
              <span className="flex items-center gap-2">
                <Icon size={17} className={`max-sm:hidden ${role === id ? 'text-mint-deep' : ''}`} aria-hidden />
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div ref={stage} className="mt-10">
        <m.div style={reduce ? undefined : { y, scale }} className="origin-top">
          <DashboardPreview role={role} />
        </m.div>
      </div>
    </section>
  )
}
