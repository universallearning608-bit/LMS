import { m } from 'framer-motion'
import { Download, FileCheck2, FileUp, GraduationCap, Smartphone } from 'lucide-react'
import SectionArt from '../SectionArt'
import EarlyGlobe from './EarlyGlobe'
import ProductShowcase from './ProductShowcase'
import { Eyebrow, heading, reveal } from './Widgets'

const top = [
  [FileUp, 'Bring Your Existing Records', 'Upload student, staff and course lists from spreadsheets instead of typing them again.'],
  [FileCheck2, 'Reports for Accreditation', 'Pull the records your NAAC or NBA files ask for, without collecting them by hand.'],
  [GraduationCap, 'Training for Your Staff', 'Faculty and office teams are walked through their own tasks before the term starts.'],
]
const bottom = [
  [Smartphone, 'No App to Install', 'Students and staff sign in from the browser on a phone or computer.'],
  [Download, 'Your Data Stays Yours', 'Export your college records whenever you need them, including if you leave.'],
]

const line = 'from-transparent via-night/15 to-transparent'

function Item({ icon: Icon, title, text, i }) {
  return (
    <m.div {...reveal(i * 0.08)} className="px-6 py-10 max-md:px-1.5 max-md:py-6">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-linear-to-br from-mint to-mint-deep text-night shadow-[0_10px_22px_-10px_var(--color-mint-deep)]">
        <Icon size={24} strokeWidth={1.9} aria-hidden />
      </span>
      <h3 className="mt-5 text-xl font-semibold tracking-tight text-balance max-md:mt-4 max-md:text-base max-md:leading-snug">{title}</h3>
      <p className="mx-auto mt-2 max-w-[20rem] text-sm leading-relaxed text-night/60 max-md:text-[13px]">{text}</p>
    </m.div>
  )
}

export default function Predictive() {
  return (
    <section id="early-action" className="relative scroll-mt-20 overflow-hidden bg-white px-5 pt-20 pb-20 text-center text-night">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[46rem] bg-[radial-gradient(45%_55%_at_28%_42%,color-mix(in_srgb,var(--color-mint)_22%,transparent),transparent),radial-gradient(45%_55%_at_72%_42%,color-mix(in_srgb,var(--color-aqua)_22%,transparent),transparent)]" />
      <div className="absolute inset-x-0 top-[20rem] bottom-0">
        <SectionArt variant="traces" />
      </div>
      <div className="relative">
        <EarlyGlobe />
        {/* the product dashboard sits between the campuses and the buying questions, full width */}
        <div className="-mx-5 mt-20">
          <ProductShowcase />
        </div>
        <m.div {...reveal()} className="mt-20">
          <Eyebrow>Before you buy</Eyebrow>
          <h2 className={`mx-auto mt-4 max-w-[20ch] ${heading}`}>Questions Colleges Ask Before Switching</h2>
          <p className="mx-auto mt-5 max-w-lg leading-relaxed text-night/65 text-balance">
            How your records move in, what your staff need to learn and what happens to your data.
          </p>
        </m.div>

        {/* phones: both rows join one two-column grid, the odd last card across the middle */}
        <div className="mx-auto mt-10 max-w-6xl max-md:mt-6 max-md:grid max-md:grid-cols-2">
          <div className="grid max-md:contents md:grid-cols-3">
            {top.map(([icon, title, text], i) => (
              <div key={title} className="relative">
                <Item icon={icon} title={title} text={text} i={i} />
                {i < 2 && <span className={`absolute inset-y-0 right-0 w-px bg-linear-to-b max-md:hidden ${line}`} />}
              </div>
            ))}
          </div>
          <div className={`h-px bg-linear-to-r max-md:hidden ${line}`} />
          <div className="mx-auto grid max-w-3xl max-md:contents md:grid-cols-2">
            {bottom.map(([icon, title, text], i) => (
              <div key={title} className="relative max-md:last:col-span-2">
                <Item icon={icon} title={title} text={text} i={i} />
                {i === 0 && <span className={`absolute inset-y-0 right-0 w-px bg-linear-to-b max-md:hidden ${line}`} />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
