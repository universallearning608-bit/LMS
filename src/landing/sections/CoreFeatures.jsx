import { m } from 'framer-motion'
import { useRef, useState } from 'react'
import SectionArt from '../SectionArt'
import { CourseOutline, GradesCard, MarkingCard, StudentRecord } from './CampusCards'
import { Eyebrow, heading, reveal } from './Widgets'

/* Each card is a different shade of the theme: emerald, teal, forest, deep sea */
const glow = (top, base) => ({
  background: `linear-gradient(180deg, rgb(15 16 20 / 0.55), rgb(15 16 20 / 0.2) 55%, transparent), linear-gradient(150deg, ${top}, ${base})`,
})
const emerald = glow('var(--color-mint-deep)', 'color-mix(in srgb, var(--color-mint-deep) 55%, var(--color-night))')
const teal = glow('color-mix(in srgb, var(--color-rotation-3) 55%, var(--color-mint-deep))', 'color-mix(in srgb, var(--color-mint-deep) 45%, var(--color-night))')
const forest = glow('color-mix(in srgb, var(--color-mint) 60%, var(--color-mint-deep))', 'color-mix(in srgb, var(--color-mint-deep) 60%, var(--color-night))')
const sea = {
  background: 'linear-gradient(100deg, var(--color-night) 10%, color-mix(in srgb, var(--color-rotation-3) 40%, var(--color-night)) 45%, var(--color-night))',
}

const card = 'lit relative overflow-hidden rounded-[22px] border border-white/30 text-left text-ink shadow-[0_30px_50px_-34px_rgb(21_22_26/0.6)] transition-shadow duration-300 hover:shadow-[0_36px_60px_-30px_rgb(21_22_26/0.7)]'

/* One swipeable card per screen on phones; on larger screens the wrapper disappears and the grid lays the card out */
const slide = 'md:contents max-md:flex max-md:w-full max-md:shrink-0 max-md:snap-center max-md:snap-always max-md:flex-col'
/* the scroll fade replaces the rise-in on phones */
const still = 'max-md:flex-1 max-md:!transform-none max-md:!opacity-100'
const TITLES = ['Courses', 'Marking', 'Results', 'Records']

function Copy({ tag, title, children }) {
  return (
    <div className="p-5">
      <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[13px]">{tag}</span>
      <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink/75">{children}</p>
    </div>
  )
}

export default function CoreFeatures() {
  const track = useRef(null)
  const [active, setActive] = useState(0)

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
    setActive(nearest)
  }
  const show = (i) => {
    const el = track.current.children[i]
    track.current.scrollTo({ left: el.offsetLeft - (track.current.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
  }

  return (
    <section id="core-features" className="relative scroll-mt-20 overflow-hidden border-t border-night/8 bg-white px-5 py-24 text-center text-night sm:py-28">
      <SectionArt variant="flow" />
      <m.div {...reveal()} className="relative">
        <Eyebrow>Core features</Eyebrow>
        <h2 className={`mx-auto mt-4 max-w-[18ch] ${heading}`}>From Syllabus to Semester Results</h2>
        <p className="mx-auto mt-5 max-w-lg leading-relaxed text-night/65 text-balance">
          The academic work your college repeats every semester: building courses, marking, publishing grades and keeping records.
        </p>
      </m.div>

      <div
        ref={track}
        onScroll={onScroll}
        className="relative mx-auto mt-16 grid max-w-6xl gap-5 lg:grid-cols-[376fr_363fr_363fr] max-md:-mx-5 max-md:mt-10 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:overflow-x-auto max-md:px-5 max-md:pb-8 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden"
      >
        <div className={slide}>
          <m.article {...reveal()} className={`${card} ${still} flex flex-col lg:row-span-2`} style={emerald}>
            <Copy tag="Courses" title="Build Each Course Once">
              Arrange videos, notes, quizzes and assignments unit by unit, then reuse the course for the next batch.
            </Copy>
            <CourseOutline />
          </m.article>
        </div>

        <div className={slide}>
          <m.article {...reveal(0.08)} className={`${card} ${still} flex flex-col`} style={teal}>
            <Copy tag="Marking" title="Mark With a Clear Rubric">
              Students see where they lost marks and what to improve, and every section is graded the same way.
            </Copy>
            <div aria-hidden className="mt-auto p-5 pt-0 max-md:my-auto"><MarkingCard /></div>
          </m.article>
        </div>

        <div className={slide}>
          <m.article {...reveal(0.16)} className={`${card} ${still} flex flex-col`} style={forest}>
            <Copy tag="Results" title="Publish Grades With Confidence">
              Check the spread of grades for each subject before results reach students.
            </Copy>
            <div aria-hidden className="mt-auto p-5 pt-0 max-md:my-auto"><GradesCard /></div>
          </m.article>
        </div>

        <div className={slide}>
          <m.article {...reveal(0.1)} className={`${card} ${still} grid max-md:flex max-md:flex-col max-md:[&>*:last-child]:my-auto md:grid-cols-[1fr_1.15fr] md:gap-4 lg:col-span-2`} style={sea}>
            <Copy tag="Records" title="One Record per Student">
              Marks, coursework and registrations stay together from the first semester to the last.
            </Copy>
            <StudentRecord />
          </m.article>
        </div>
      </div>
      <div className="relative flex justify-center gap-1 md:hidden">
        {TITLES.map((name, i) => (
          <button key={name} type="button" onClick={() => show(i)} aria-label={`Show ${name} card`} aria-current={active === i} className="grid h-6 min-w-6 place-items-center">
            <span className={`h-2 rounded-full transition-all duration-300 ${active === i ? 'w-6 bg-mint-deep' : 'w-2 bg-night/20'}`} />
          </button>
        ))}
      </div>
      <p className="relative mt-8 max-md:mt-4 text-sm text-night/55">Names and figures in these screens are examples.</p>
    </section>
  )
}
