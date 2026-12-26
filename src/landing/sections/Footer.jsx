import { m } from 'framer-motion'
import { ArrowUpRight, Mail, MapPin, Phone, Sparkles } from 'lucide-react'
import Logo from '../Logo'
import { demoUrl, nav, site } from '../site'
import FooterPlanet from './FooterPlanet'

const link = 'inline-flex items-center gap-2 py-2 text-sm text-ink/55 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-mint'
const heading = 'mb-3 font-semibold'
const button =
  'glass inline-flex h-14 w-64 items-center justify-center gap-2.5 rounded-full font-medium focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-mint'

/** A rounded, planet-like top edge. Everything above the curve stays white. */
function Horizon() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute top-4 left-1/2 aspect-square w-[max(185%,75rem)] -translate-x-1/2 rounded-full bg-night"
        style={{
          boxShadow: [
            '0 -2px 0 0 color-mix(in srgb, var(--color-mint) 75%, transparent)',
            '0 -6px 22px 0 color-mix(in srgb, var(--color-mint) 45%, transparent)',
            'inset 0 40px 70px -40px color-mix(in srgb, var(--color-mint) 28%, transparent)',
          ].join(','),
        }}
      />
      {/* fills the lower corners once the circle starts to curve away */}
      <div className="absolute inset-x-0 top-[30rem] bottom-0 bg-night" />
      <FooterPlanet />
    </div>
  )
}

export default function Footer() {
  const { email, phone, address } = site.contact
  return (
    <footer className="relative overflow-hidden bg-white">
      <Horizon />

      <m.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.6 }}
        className="relative px-5 pt-28 text-center"
      >
        <h2 className="mx-auto max-w-3xl font-display text-[clamp(2.5rem,5.5vw,4.25rem)] leading-[1.08] font-normal tracking-[-0.01em] text-balance">
          See it with your own subjects.
        </h2>
        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-ink/60 text-balance">
          Bring a few of your courses to the demo and ask every question before your college commits to anything.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
          <a href={demoUrl} className={`${button} glass-mint`}>
            <Sparkles size={18} aria-hidden /> Request a demo
          </a>
          <a href="#core-features" className={`${button} glass-dark`}>
            Explore features
          </a>
        </div>
      </m.div>

      <div className="relative mx-auto max-w-6xl px-5 pt-28">
          <div className="grid grid-cols-2 gap-8 sm:flex sm:justify-between">
            <nav aria-label="Footer">
              <h2 className={heading}>Explore</h2>
              <ul>
                {nav.map((item) => (
                  <li key={item.href}><a className={link} href={item.href}>{item.label}</a></li>
                ))}
              </ul>
            </nav>
            <div>
              <h2 className={heading}>Social</h2>
              <ul>
                {site.social.map((s) => (
                  <li key={s.label}><a className={link} href={s.href} target="_blank" rel="noreferrer"><ArrowUpRight size={15} aria-hidden />{s.label}</a></li>
                ))}
              </ul>
            </div>
            <address className="not-italic max-sm:col-span-2">
              <h2 className={heading}>Contact</h2>
              <a className={`${link} flex! w-fit`} href={`mailto:${email}`}><Mail size={15} aria-hidden />{email}</a>
              <a className={`${link} flex! w-fit`} href={`tel:${phone.replace(/\s/g, '')}`}><Phone size={15} aria-hidden />{phone}</a>
              <p className="flex items-start gap-2 py-2 text-sm text-ink/55"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden />{address}</p>
            </address>
          </div>

        <div className="mt-20 h-px bg-linear-to-r from-transparent via-ink/20 to-transparent" />
        <div className="flex flex-wrap items-center justify-between gap-4 py-8">
          <a href="#top" aria-label="Learnivora LMS, back to top"><Logo /></a>
          <p className="text-sm text-ink/50">© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
