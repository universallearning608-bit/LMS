import { AnimatePresence, m } from 'framer-motion'
import { Building2, Layers, Network, Send, ShieldCheck, SlidersHorizontal, Timer } from 'lucide-react'
import { useState } from 'react'
import Pill from './Pill'

const reasons = [
  ['Built for schools and colleges', Building2, 'Classes, sections, terms and branches work the way your institution already does.'],
  ['Scales with you', Layers, 'Start with one department and add campuses as you grow.'],
  ['Fits your institution', SlidersHorizontal, 'Choose the structure, roles and approval steps you need.'],
  ['Secure by design', ShieldCheck, 'Each person sees only what their role and branch allow.'],
  ['Managed centrally', Network, 'One administrator view across every campus.'],
  ['Time back for teachers', Timer, 'Quizzes are marked for you and attendance fills itself in.'],
  ['Families kept informed', Send, 'Progress and attendance reports go out to parents.'],
]

export default function WhyChoose() {
  const [active, setActive] = useState(3)

  return (
    <section id="why" className="scroll-mt-20 bg-ink px-4 pb-24 text-night sm:pb-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          <Pill>Why Learnivora</Pill>
          <h2 className="mt-5 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.08] tracking-[-0.01em]">
            Why institutions<br />choose us
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-night/60">
            One system for students, teachers and administrators, with clear limits on who can see and change what.
          </p>
        </div>

        <ul className="space-y-2.5 rounded-3xl bg-night/4 p-3 sm:p-6">
          {reasons.map(([title, Icon, detail], i) => {
            const on = active === i
            return (
              <li key={title}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                  aria-expanded={on}
                  className={`flex w-full items-center gap-4 rounded-2xl p-2.5 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-mint-deep ${on ? 'bg-night text-ink shadow-[0_16px_30px_-18px_rgb(21_22_26/0.7)]' : 'bg-white text-night/65'}`}
                >
                  <span className={`grid size-12 shrink-0 place-items-center rounded-xl transition-colors duration-200 ${on ? 'bg-mint-deep text-night' : 'bg-night/5'}`}>
                    <Icon size={21} strokeWidth={1.7} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{title}</span>
                    <AnimatePresence initial={false}>
                      {on && (
                        <m.span initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="block overflow-hidden text-sm leading-relaxed text-ink/60">
                          {detail}
                        </m.span>
                      )}
                    </AnimatePresence>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
