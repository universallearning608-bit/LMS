import { m } from 'framer-motion'
import { BadgeCheck, CalendarDays, ListChecks, Plus } from 'lucide-react'
import SectionArt from '../SectionArt'
import useAutoSwipe from '../useAutoSwipe'
import { ApprovalsCard, QuizCard, TimetableCard } from './CampusCards'
import { Eyebrow, heading, reveal } from './Widgets'

/* [left %, top %] on the 690 x 706 card cluster */
const cards = [
  [TimetableCard, 43, 0],
  [ApprovalsCard, 0, 34],
  [QuizCard, 47.8, 68.1],
]
const tiles = [
  [CalendarDays, 30.3, 0],
  [BadgeCheck, 54.6, 34],
  [ListChecks, 35, 68],
  [Plus, 35, 80.2],
]

/* [position and size, drift delay] */
const glows = [
  ['top-[2%] right-[4%] h-[60%] w-[46%]', '0s'],
  ['bottom-[0%] right-[28%] h-[56%] w-[40%]', '-4s'],
  ['bottom-[6%] -left-[10%] h-[46%] w-[36%]', '-7s'],
]

export default function Overview() {
  const swipe = useAutoSwipe(cards.length, { query: '(max-width: 639px)' })

  return (
    <section id="overview-more" className="relative scroll-mt-20 overflow-hidden bg-white px-5 py-24 text-night sm:py-28">
      {/* soft green light drifting behind the cards, visible as soon as the section is */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {glows.map(([place, delay]) => (
          <span key={place} className={`absolute animate-[aurora_11s_ease-in-out_infinite] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-mint)_34%,transparent),transparent)] motion-reduce:animate-none ${place}`} style={{ animationDelay: delay }} />
        ))}
      </div>
      <SectionArt variant="register" />
      <div className="relative mx-auto grid max-w-[78rem] items-center gap-14 lg:grid-cols-[0.8fr_1.2fr]">
        <m.div {...reveal()}>
          <Eyebrow>A day on campus</Eyebrow>
          <h2 className={`mt-4 ${heading}`}>Less Paperwork for Your Faculty and Office</h2>
          <p className="mt-6 max-w-md leading-relaxed text-night/65">
            Publish the timetable, clear student requests and run unit quizzes from the same place, with no registers or spreadsheets to chase.
          </p>
        </m.div>

        <div className="min-w-0">
        <div
          {...swipe.props}
          aria-hidden
          className="relative mx-auto w-full max-w-[43rem] sm:aspect-[690/706] max-sm:-mx-5 max-sm:flex max-sm:w-auto max-sm:snap-x max-sm:snap-mandatory max-sm:gap-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:pb-14 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden"
        >
          {cards.map(([Widget, left, top], i) => (
            <div key={i} className="sm:contents max-sm:flex max-sm:w-full max-sm:shrink-0 max-sm:snap-center max-sm:flex-col">
              <m.div {...reveal(i * 0.12)} className="max-sm:flex-1 max-sm:!transform-none max-sm:!opacity-100 max-sm:*:h-full sm:absolute sm:top-(--y) sm:left-(--x) sm:w-[52.2%]" style={{ '--x': `${left}%`, '--y': `${top}%` }}>
                <Widget />
              </m.div>
            </div>
          ))}
          {tiles.map(([Icon, left, top], i) => (
            <m.span key={i} {...reveal(0.2 + i * 0.08)} className="absolute grid aspect-square w-[10.2%] place-items-center rounded-[22%] bg-linear-to-b from-night to-bg text-ink shadow-[0_18px_30px_-16px_rgb(21_22_26/0.6)] ring-1 ring-night/10 max-sm:hidden" style={{ left: `${left}%`, top: `${top}%` }}>
              <Icon className="size-[48%] text-mint" strokeWidth={2} />
            </m.span>
          ))}
        </div>
        <div className="relative -mt-8 flex justify-center gap-1 sm:hidden">
          {cards.map((_, i) => (
            <button key={i} type="button" onClick={() => swipe.pick(i)} aria-label={`Show card ${i + 1}`} aria-current={swipe.active === i} className="grid h-6 min-w-6 place-items-center">
              <span className={`h-2 rounded-full transition-all duration-300 ${swipe.active === i ? 'w-6 bg-mint-deep' : 'w-2 bg-night/20'}`} />
            </button>
          ))}
        </div>
        </div>
      </div>
    </section>
  )
}
