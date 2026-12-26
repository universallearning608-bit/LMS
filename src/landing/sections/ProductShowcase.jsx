import { m } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import Button from '../../components/ui/Button'
import SectionArt from '../SectionArt'
import { demoUrl } from '../site'
import ProductDashboard from './ProductDashboard'

/* fine column rules on the light half, fading out before the stage */
const rules = {
  backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 63px, rgb(21 22 26 / 0.05) 63px 64px)',
  maskImage: 'linear-gradient(180deg, transparent, black 25%, transparent 60%)',
}
/* the deep green stage the dashboard stands on */
const stage = {
  background: 'linear-gradient(180deg, color-mix(in srgb, var(--color-mint-deep) 14%, var(--color-bg)), color-mix(in srgb, var(--color-mint-deep) 34%, var(--color-night)))',
}

export default function ProductShowcase() {
  return (
    <section id="overview" className="relative scroll-mt-20 overflow-hidden bg-ink px-4 pt-20 text-center text-night sm:pt-28">
      <div aria-hidden className="absolute inset-0" style={rules} />
      <div aria-hidden className="absolute inset-x-3 bottom-0 h-[41rem] overflow-hidden rounded-[28px]" style={stage}>
        <SectionArt variant="levels" />
      </div>
      <h2 className="relative mx-auto max-w-3xl font-display text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.08] tracking-[-0.01em] text-balance">
        Run your whole institution with confidence
      </h2>
      <p className="relative mx-auto mt-5 max-w-xl text-lg leading-relaxed text-night/65 text-balance">
        See attendance, coursework, live classes and results in one dashboard, so problems show up while there is still time to act.
      </p>
      <Button href={demoUrl} variant="night" className="relative mt-8">
        Request a demo <ArrowUpRight size={18} aria-hidden />
      </Button>

      <m.div
        initial={{ opacity: 0, y: 48 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7 }}
        className="relative mx-auto mt-14 h-[38rem] max-w-6xl rounded-t-[28px] border border-b-0 border-white/20 bg-white/10 px-2 pt-2 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] sm:px-3 sm:pt-3"
        role="img"
        aria-label="Sample Learnivora administrator dashboard showing a live class, tasks waiting for approval or grading, today's timetable and syllabus progress by course"
      >
        <div aria-hidden className="h-full">
          <ProductDashboard />
        </div>
      </m.div>
    </section>
  )
}
