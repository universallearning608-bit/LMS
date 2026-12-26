import { m } from 'framer-motion'
import { Headset, ReceiptText, RefreshCw, ShieldCheck } from 'lucide-react'
import SectionArt from '../SectionArt'
import { Eyebrow, heading, reveal } from './Widgets'

const mix = (a, amount, b = 'var(--color-night)') => `color-mix(in srgb, ${a} ${amount}%, ${b})`

/* Top to bottom. side: which way the leader line runs */
const layers = [
  { title: 'Pricing You Can Budget For', text: 'A written quote up front, so your management knows the yearly cost before approving it.', icon: ReceiptText, colour: mix('var(--color-rotation-3)', 55, 'var(--color-mint-deep)'), side: -1 },
  { title: 'A Person to Call', text: 'A named contact for your institution when something needs fixing, not only a ticket form.', icon: Headset, colour: 'var(--color-mint-deep)', side: 1 },
  { title: 'Updates Included', text: 'Improvements reach your college without a new purchase or a reinstall.', icon: RefreshCw, colour: mix('var(--color-mint)', 65, 'var(--color-mint-deep)'), side: -1 },
  { title: 'Protected and Backed Up', text: 'Encrypted connections and regular backups guard your academic records.', icon: ShieldCheck, colour: mix('var(--color-rotation-3)', 70), side: 1 },
]

const CX = 550
const RX = 130
const RY = 66
const DEPTH = 24
const cy = (i) => 80 + i * 122

function Disc({ i, icon: Icon, colour }) {
  const y = cy(i)
  return (
    <m.g initial={{ opacity: 0, y: -24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (3 - i) * 0.12, duration: 0.5 }}>
      <path d={`M${CX - RX} ${y}v${DEPTH}a${RX} ${RY} 0 0 0 ${RX * 2} 0v${-DEPTH}Z`} style={{ fill: mix(colour, 45), stroke: colour }} />
      <ellipse cx={CX} cy={y} rx={RX} ry={RY} style={{ fill: mix(colour, 72), stroke: mix('white', 40, colour) }} />
      {/* a raised tile with the icon, drawn in isometric */}
      <g transform={`translate(${CX} ${y})`}>
        <rect x="-36" y="-36" width="72" height="72" rx="12" transform="translate(0 5) matrix(.866 .5 -.866 .5 0 0)" style={{ fill: mix(colour, 30) }} />
        <g transform="matrix(.866 .5 -.866 .5 0 0)">
          <rect x="-36" y="-36" width="72" height="72" rx="12" style={{ fill: mix('white', 72, colour) }} />
          <Icon x={-23} y={-23} width={46} height={46} strokeWidth={1.8} style={{ color: mix(colour, 45) }} />
        </g>
      </g>
    </m.g>
  )
}

/* lowest first, so each disc sits on the one below */
const Stack = () => [3, 2, 1, 0].map((i) => <Disc key={i} i={i} {...layers[i]} />)

export default function WhyStack() {
  return (
    <section id="why-learnivora" className="relative scroll-mt-20 overflow-hidden border-t border-night/8 bg-white px-5 py-24 text-center text-night sm:py-28 max-sm:px-4 max-sm:py-12">
      {/* the grid drawing crosses the text on phones, so it stays off there */}
      <div className="max-sm:hidden">
        <SectionArt variant="iso" />
      </div>
      <m.div {...reveal()} className="relative">
        <Eyebrow>Why Learnivora</Eyebrow>
        <h2 className={`mx-auto mt-4 max-w-[22ch] ${heading}`}>What Your College Gets After Signing</h2>
        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-night/65 text-balance">
          Features matter on demo day. These are what matter for the years after it.
        </p>
      </m.div>

      <div className="relative mx-auto mt-10 max-w-[1100px] max-sm:mt-6 lg:aspect-[1100/540]">
        <svg aria-hidden viewBox="0 0 1100 540" className="w-full max-lg:hidden">
          {layers.map(({ title, colour, side }, i) => (
            <g key={title}>
              <path d={`M${CX + side * RX} ${cy(i) + 8}H${CX + side * 535}`} style={{ stroke: colour }} strokeWidth="1.5" />
              <circle cx={CX + side * 535} cy={cy(i) + 8} r="5" style={{ fill: colour }} />
            </g>
          ))}
          <Stack />
        </svg>
        {/* small screens: the stack alone, cropped to its own width */}
        <svg aria-hidden viewBox={`${CX - RX - 4} 0 ${RX * 2 + 8} 540`} className="mx-auto mb-12 w-56 max-sm:mb-5 max-sm:w-28 lg:hidden">
          <Stack />
        </svg>

        {/* below lg each point is a card, marked with the icon and colour of its disc */}
        <ul className="max-lg:mx-auto max-lg:grid max-lg:max-w-2xl max-lg:gap-3 max-sm:grid-cols-2 max-sm:gap-2.5 sm:max-lg:grid-cols-2">
          {layers.map(({ title, text, side, icon: Icon, colour }, i) => (
            <li key={title} className={`text-left max-lg:flex max-lg:items-start max-lg:gap-3.5 max-lg:rounded-2xl max-lg:border max-lg:border-night/8 max-lg:bg-white max-lg:p-4 max-sm:flex-col max-sm:gap-2.5 max-sm:p-3 max-lg:shadow-[0_14px_28px_-22px_rgb(21_22_26/0.45)] lg:absolute lg:top-(--y) lg:w-[27%] ${side < 0 ? 'lg:left-[1.5%]' : 'lg:right-[1.5%]'}`} style={{ '--y': `${((cy(i) + 24) / 540) * 100}%` }}>
              <span aria-hidden className="grid size-11 max-sm:size-9 shrink-0 place-items-center rounded-xl text-white lg:hidden" style={{ background: colour }}>
                <Icon size={22} strokeWidth={1.9} />
              </span>
              <div>
                <h3 className="text-xl font-semibold tracking-tight max-lg:text-base max-lg:leading-snug max-sm:text-sm">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-night/60 max-lg:mt-1 max-sm:text-xs max-sm:leading-normal">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
