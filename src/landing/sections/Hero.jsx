import { m } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Notch from '../Notch'
import { demoUrl } from '../site'
import CourseWall from '../CourseWall'
import SiteNav from '../SiteNav'
import HeroPanels from './HeroPanels'
import TrustedBy from './TrustedBy'

const rise = (delay) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.6 },
})

const button =
  'glass inline-flex h-12 w-64 max-sm:h-11 items-center justify-center gap-2.5 rounded-full text-[15px] font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint'

/* mint gradient for the words that carry the headline */
const accent = 'bg-linear-to-r from-mint via-aqua to-mint-deep bg-clip-text pb-[0.08em] text-transparent'

export default function Hero() {
  return (
    <section id="top">
      <div className="bg-ink p-3 max-sm:p-0">
        <div className="relative flex min-h-[max(calc(100svh+4rem),46rem)] flex-col overflow-hidden rounded-[24px] bg-bg max-sm:min-h-svh max-sm:rounded-none">
          <CourseWall />
          <SiteNav />

          {/* centred between the top tab (4rem) and the cards, with equal space above and below */}
          <div className="relative flex flex-1 flex-col justify-center px-5 pt-24 pb-6 text-center max-sm:pt-16 max-sm:pb-3">
            <m.h1 {...rise(0)} className="mx-auto max-w-[68rem] font-display text-[clamp(2.25rem,min(3.9vw,7.4svh),3.5rem)] leading-[1.12] tracking-[-0.01em] text-balance max-sm:text-[2rem]">
              The <span className={accent}>L</span>earning <span className={accent}>M</span>anagement <span className={accent}>S</span>ystem <span className="lg:block">for <span className={accent}>Colleges and Universities.</span></span>
            </m.h1>
            <m.p {...rise(0.12)} className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-ink/70 max-sm:mt-3 max-sm:text-[15px] max-sm:leading-normal">
              See what your <span className="font-medium text-mint">students, faculty and office staff</span> would do in Learnivora each day, then decide if it suits your institution.
            </m.p>
            <m.div {...rise(0.18)} className="mt-8 flex flex-wrap items-center justify-center gap-4 max-sm:mt-4 max-sm:gap-2.5">
              {/* phones go to the sign-in page; wider screens scroll to the overview */}
              <a href="/login" className={`${button} glass-dark sm:hidden`}>
                Explore the platform <ArrowRight size={17} className="glass-arrow" aria-hidden />
              </a>
              <a href="#overview" className={`${button} glass-dark max-sm:hidden`}>
                Explore the platform <ArrowRight size={17} className="glass-arrow" aria-hidden />
              </a>
              <a href={demoUrl} className={`${button} glass-light`}>
                Schedule a demonstration
              </a>
            </m.div>
          </div>

          {/* The cards peek into the first screen; the name strip appears on scroll */}
          <div className="relative">
            <div className="relative mb-5 max-sm:hidden">
              <HeroPanels />
            </div>
            <Notch edge="bottom" className="relative mx-auto h-[4.5rem] w-[calc(100%-2rem)] max-w-5xl max-sm:hidden lg:w-[calc(100%-18rem)]">
              <TrustedBy />
            </Notch>
          </div>
        </div>
        {/* phones have no tab: the names scroll on the page just under the frame */}
        <div className="h-20 sm:hidden">
          <TrustedBy />
        </div>
        <p className="flex min-h-14 items-center justify-center px-4 pt-2 text-center text-sm text-night/60 max-sm:pt-0">
          Built for schools, colleges and universities. Names shown are samples.
        </p>
      </div>
    </section>
  )
}
