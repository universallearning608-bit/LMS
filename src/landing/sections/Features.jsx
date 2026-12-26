import { m } from 'framer-motion'
import { Plus, Sparkles } from 'lucide-react'
import LogoMark from '../LogoMark'
import { demoUrl } from '../site'
import Pill from './Pill'

const shell = 'rounded-3xl bg-night/4 p-2'
const completion = [24, 52, 38, 46, 76, 90]
const teachers = [['MI', 'bg-rotation-1'], ['AR', 'bg-rotation-3'], ['ST', 'bg-mint'], ['PN', 'bg-rotation-4'], ['RK', 'bg-rotation-2']]

const reveal = (delay) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { delay, duration: 0.55 },
})

function Caption({ title, children }) {
  return (
    <div className="px-3 py-4">
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-night/60">{children}</p>
    </div>
  )
}

function Rings() {
  return (
    <div aria-hidden className="relative grid aspect-square w-[78%] place-items-center">
      {[0, 4, 8, 12, 16].map((inset, i) => (
        <span key={inset} className="absolute rounded-full border-mint" style={{ inset: `${inset}px`, borderWidth: 1.5, opacity: 0.85 - i * 0.14 }} />
      ))}
      <span className="absolute inset-0 rounded-full shadow-[0_0_50px_color-mix(in_srgb,var(--color-mint)_55%,transparent),inset_0_0_60px_color-mix(in_srgb,var(--color-mint)_45%,transparent)]" />
      <LogoMark className="size-16" />
    </div>
  )
}

export default function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-ink px-4 py-24 text-night sm:py-28">
      <div className="text-center">
        <Pill>Core features</Pill>
        <h2 className="mt-5 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.08] tracking-[-0.01em]">
          Powerful features,<br />built for teaching
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-night/60 text-balance">Everything your staff need to teach, assess and keep track, without juggling separate tools.</p>
      </div>

      <div className="mx-auto mt-14 grid max-w-6xl gap-4 lg:grid-cols-3">
        <m.div {...reveal(0)} className={shell}>
          <div className="flex h-full items-center gap-4 rounded-2xl bg-white p-6">
            <p className="font-display text-7xl leading-none">3</p>
            <p className="text-lg leading-snug font-medium">portals that share<br />one record</p>
          </div>
        </m.div>
        <m.div {...reveal(0.08)} className={`${shell} lg:col-span-2`}>
          <div className="flex h-full flex-wrap items-center justify-between gap-5 rounded-2xl bg-white p-6">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">Teachers and classes together</h3>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-night/60">Announcements, messages and class schedules sit beside the coursework they belong to.</p>
            </div>
            <div aria-hidden className="flex -space-x-3">
              {teachers.map(([initials, tone]) => (
                <span key={initials} className={`grid size-14 place-items-center rounded-full text-sm font-semibold ring-4 ring-white ${tone}`}>{initials}</span>
              ))}
              <span className="grid size-14 place-items-center rounded-full bg-night text-ink ring-4 ring-white"><Plus size={20} /></span>
            </div>
          </div>
        </m.div>

        <m.div {...reveal(0)} className={`${shell} flex flex-col`}>
          <div className="grid flex-1 place-items-center rounded-2xl bg-night py-8 text-ink"><Rings /></div>
          <Caption title="Attendance from live classes">The video session records who joined and when, so nobody marks a register by hand.</Caption>
        </m.div>

        <m.div {...reveal(0.08)} className="flex flex-col gap-4">
          <div className={`${shell} flex-1`}>
            <div className="flex h-full min-h-72 flex-col rounded-2xl bg-mint-deep p-6">
              <p className="flex items-center gap-3">
                <span className="font-display text-7xl leading-none">84%</span>
                <span className="leading-snug font-medium">course completion<span className="block text-xs font-normal opacity-70">Sample data</span></span>
              </p>
              <div aria-hidden className="mt-6 flex min-h-32 flex-1 items-end gap-2.5">
                {completion.map((value, i) => (
                  <m.span
                    key={value}
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.15 + i * 0.07, duration: 0.5 }}
                    style={{ height: `${value}%` }}
                    className={`flex-1 origin-bottom rounded-lg ${i === 4 ? 'bg-ink' : 'bg-white/30'}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className={shell}>
            <a href={demoUrl} className="glass glass-dark flex h-24 items-center justify-center gap-3 rounded-2xl text-xl font-medium">
              <Sparkles size={22} className="text-mint" aria-hidden /> Request a demo
            </a>
          </div>
        </m.div>

        <m.div {...reveal(0.16)} className={`${shell} flex flex-col`}>
          <div className="relative min-h-80 flex-1 overflow-hidden rounded-2xl bg-night text-ink">
            <p className="flex items-center gap-3 p-6">
              <span className="font-display text-6xl leading-none">Auto</span>
              <span className="leading-snug font-medium">marked<br />quizzes</span>
            </p>
            <svg aria-hidden viewBox="0 0 100 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[62%] w-full">
              <defs>
                <linearGradient id="quiz-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--color-mint-deep)" stopOpacity="0.55" />
                  <stop offset="1" stopColor="var(--color-mint-deep)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 38C6 36 9 46 16 40S25 24 34 26S46 30 54 21S62 24 70 22S82 2 90 3S97 8 100 9V60H0Z" fill="url(#quiz-fill)" />
              <path d="M0 38C6 36 9 46 16 40S25 24 34 26S46 30 54 21S62 24 70 22S82 2 90 3S97 8 100 9" fill="none" stroke="var(--color-mint)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <Caption title="Assessment engine">Quizzes are marked as soon as they are submitted, and results reach the class record straight away.</Caption>
        </m.div>
      </div>
    </section>
  )
}
