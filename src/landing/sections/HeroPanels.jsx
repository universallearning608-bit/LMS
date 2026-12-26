import { m } from 'framer-motion'
import { BookOpen, ClipboardCheck, Video } from 'lucide-react'
import useAutoSwipe from '../useAutoSwipe'

/* The three things a student does most: attend a class, get work marked, follow a course. Names and figures are samples. */
/* phones: the cards turn into dark frosted glass */
const glass = 'max-sm:border max-sm:border-white/15 max-sm:bg-transparent max-sm:bg-linear-to-br max-sm:from-white/14 max-sm:via-white/5 max-sm:to-mint/10 max-sm:text-ink max-sm:shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_20px_40px_-24px_rgb(0_0_0/0.8)] max-sm:backdrop-blur-xl'
/* secondary text on either surface */
const faint = 'text-night/55 max-sm:text-ink/60'
const card = 'flex flex-col rounded-2xl bg-ink p-5 text-left text-night shadow-[0_24px_60px_-24px_rgb(0_0_0/0.7)] ' + glass

function Head({ Icon, title, note }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-lg bg-mint-deep/15 text-mint-deep max-sm:bg-mint/15 max-sm:text-mint"><Icon size={18} aria-hidden /></span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className={`block text-xs ${faint}`}>{note}</span>
      </span>
    </div>
  )
}

/* phones: one card to a screen, moving on by itself */
const slide = 'max-md:w-full max-md:shrink-0 max-md:snap-center'

export default function HeroPanels() {
  const swipe = useAutoSwipe(3, { query: '(max-width: 767px)' })

  return (
    <m.div
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.7 }}
      className="mx-auto w-[calc(100%-2rem)] max-w-5xl"
    >
      <div
        {...swipe.props}
        className="relative grid items-start gap-4 md:grid-cols-[1fr_1.35fr_1fr] max-md:flex max-md:snap-x max-md:snap-mandatory max-md:items-stretch max-md:overflow-x-auto max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden"
      >
      <article className={`${card} ${slide} h-52 md:mt-8 max-md:h-60 max-sm:h-52 max-sm:p-4`}>
        <Head Icon={Video} title="Live class" note="Operating Systems, III year CSE" />
        <p className="mt-4 text-lg leading-snug font-semibold tracking-tight">Process scheduling</p>
        <p className={`text-sm ${faint}`}>Today, 10:00 AM with Dr. Meera Iyer</p>
        <div className="mt-auto flex items-center justify-between gap-2 text-xs">
          <span className={`${faint}`}>86 students joined</span>
          <span className="rounded-lg bg-night px-3 py-1.5 font-semibold text-white max-sm:bg-mint max-sm:text-night">Join class</span>
        </div>
      </article>

      <article className={`${card} ${slide} h-60 max-sm:h-52 max-sm:p-4`}>
        <Head Icon={ClipboardCheck} title="Assignment graded" note="Compiler Design, unit 2" />
        <div className="mt-4 flex items-end justify-between gap-3">
          <p className="text-base leading-snug font-semibold tracking-tight">Build an LL(1) parsing table</p>
          <p className="shrink-0 text-2xl leading-none font-semibold tracking-tight tabular-nums">18<span className="text-sm text-night/45 max-sm:text-ink/50"> / 20</span></p>
        </div>
        <p className="mt-3 rounded-xl bg-mint-deep/18 max-sm:bg-mint/15 px-3.5 py-2 text-sm leading-snug">Table is correct. Show how you removed the left recursion.</p>
        <p className={`mt-auto text-xs ${faint} md:max-lg:hidden`}>Marked by faculty, added to the gradebook</p>
      </article>

      <article className={`${card} ${slide} h-52 md:mt-8 max-md:h-60 max-sm:h-52 max-sm:p-4`}>
        <Head Icon={BookOpen} title="My course" note="Data Structures" />
        <p className="mt-4 flex items-baseline gap-2">
          <span className="text-3xl font-semibold tracking-tight tabular-nums">72%</span>
          <span className={`text-sm ${faint}`}>8 of 11 lessons</span>
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-night/8 max-sm:bg-white/12">
          <div className="h-full w-[72%] rounded-full bg-mint-deep" />
        </div>
        <p className={`mt-auto text-xs ${faint}`}>Next lesson: Trees and traversal</p>
      </article>
      </div>
      <div className="mt-2 flex justify-center gap-1 md:hidden">
        {[0, 1, 2].map((i) => (
          <button key={i} type="button" onClick={() => swipe.pick(i)} aria-label={`Show card ${i + 1}`} aria-current={swipe.active === i} className="grid h-6 min-w-6 place-items-center">
            <span className={`h-2 rounded-full transition-all duration-300 ${swipe.active === i ? 'w-6 bg-mint' : 'w-2 bg-ink/30'}`} />
          </button>
        ))}
      </div>
    </m.div>
  )
}
