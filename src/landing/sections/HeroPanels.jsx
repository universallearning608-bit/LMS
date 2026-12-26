import { m } from 'framer-motion'
import { BookOpen, ClipboardCheck, Video } from 'lucide-react'

/* The three things a student does most: attend a class, get work marked, follow a course. Names and figures are samples. */
const card = 'flex flex-col rounded-2xl bg-ink p-5 text-left text-night shadow-[0_24px_60px_-24px_rgb(0_0_0/0.7)]'

function Head({ Icon, title, note }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-lg bg-mint-deep/15 text-mint-deep"><Icon size={18} aria-hidden /></span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-night/55">{note}</span>
      </span>
    </div>
  )
}

export default function HeroPanels() {
  return (
    <m.div
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.7 }}
      className="mx-auto grid w-[calc(100%-2rem)] max-w-5xl items-start gap-4 md:grid-cols-[1fr_1.35fr_1fr]"
    >
      <article className={`${card} mt-8 h-52 max-md:hidden`}>
        <Head Icon={Video} title="Live class" note="Operating Systems, III year CSE" />
        <p className="mt-4 text-lg leading-snug font-semibold tracking-tight">Process scheduling</p>
        <p className="text-sm text-night/55">Today, 10:00 AM with Dr. Meera Iyer</p>
        <div className="mt-auto flex items-center justify-between gap-2 text-xs">
          <span className="text-night/55">86 students joined</span>
          <span className="rounded-lg bg-night px-3 py-1.5 font-semibold text-white">Join class</span>
        </div>
      </article>

      <article className={`${card} h-60`}>
        <Head Icon={ClipboardCheck} title="Assignment graded" note="Compiler Design, unit 2" />
        <div className="mt-4 flex items-end justify-between gap-3">
          <p className="text-base leading-snug font-semibold tracking-tight">Build an LL(1) parsing table</p>
          <p className="shrink-0 text-2xl leading-none font-semibold tracking-tight tabular-nums">18<span className="text-sm text-night/45"> / 20</span></p>
        </div>
        <p className="mt-3 rounded-xl bg-mint-deep/18 px-3.5 py-2 text-sm leading-snug">Table is correct. Show how you removed the left recursion.</p>
        <p className="mt-auto text-xs text-night/55 md:max-lg:hidden">Marked by faculty, added to the gradebook</p>
      </article>

      <article className={`${card} mt-8 h-52 max-md:hidden`}>
        <Head Icon={BookOpen} title="My course" note="Data Structures" />
        <p className="mt-4 flex items-baseline gap-2">
          <span className="text-3xl font-semibold tracking-tight tabular-nums">72%</span>
          <span className="text-sm text-night/55">8 of 11 lessons</span>
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-night/8">
          <div className="h-full w-[72%] rounded-full bg-mint-deep" />
        </div>
        <p className="mt-auto text-xs text-night/55">Next lesson: Trees and traversal</p>
      </article>
    </m.div>
  )
}
