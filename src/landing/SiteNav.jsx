import { AnimatePresence, m, useMotionValueEvent, useScroll } from 'framer-motion'
import { ArrowRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import Button from '../components/ui/Button'
import Logo from './Logo'
import LogoMark from './LogoMark'
import Notch from './Notch'
import { demoUrl, nav, site } from './site'

function MobileMenu({ open, onClose }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <m.div
          id="mobile-menu"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-x-3 top-3 z-50 rounded-3xl bg-bg p-5 text-ink ring-1 ring-primary/15 sm:right-auto sm:w-96"
        >
          <div className="flex items-center justify-between">
            <Logo />
            <button type="button" onClick={onClose} aria-label="Close menu" className="p-2 text-primary">
              <X />
            </button>
          </div>
          <nav className="mt-4 flex flex-col">
            {nav.map((item) => (
              <a key={item.href} href={item.href} onClick={onClose} className="border-t border-primary/10 py-4 font-display text-2xl font-normal">
                {item.label}
              </a>
            ))}
          </nav>
          <div className="grid grid-cols-2 gap-3 pt-3">
            <Button variant="secondary" size="sm" href={site.loginUrl}>Log In</Button>
            <Button size="sm" href={demoUrl} onClick={onClose}>Request a demo</Button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}

/* The nav item whose section is under the bar, or null between them */
function useActiveSection(scrollY) {
  const [active, setActive] = useState(null)
  useMotionValueEvent(scrollY, 'change', () => {
    const match = nav.find(({ href }) => {
      const box = document.querySelector(href)?.getBoundingClientRect()
      return box && box.top <= 160 && box.bottom > 160
    })
    setActive(match?.href ?? null)
  })
  return active
}

export default function SiteNav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { scrollY } = useScroll()
  const active = useActiveSection(scrollY)
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 640))

  const menuButton = (tone) => (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-expanded={open}
      aria-controls="mobile-menu"
      aria-label="Open menu"
      className={`grid size-10 place-items-center rounded-full lg:hidden ${tone}`}
    >
      <Menu size={20} />
    </button>
  )

  return (
    <>
      <header className="absolute inset-x-0 top-0 z-20 grid h-16 grid-cols-[1fr_auto_1fr] items-start px-4 sm:px-6">
        {/* holds the left column so the name stays centred */}
        <span />

        <Notch className="h-16" glow>
          <a href="#top" aria-label="Learnivora LMS, back to top" className="flex h-full items-center pb-1 text-night max-sm:text-ink">
            <Logo className="sm:hidden [&>span]:text-[1.375rem] [&>img]:size-10" />
            <LogoMark className="mr-3 size-11 max-sm:hidden max-md:mr-2 max-md:size-9" />
            <span className="translate-y-[3px] font-[family-name:var(--font-display)] text-[1.1875rem] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase max-lg:text-[1.0625rem] max-md:translate-y-0.5 max-md:text-[0.9375rem] max-md:tracking-[0.08em] max-sm:hidden">Learnivora LMS</span>
          </a>
        </Notch>

        <div className="mt-2.5 flex h-11 items-center gap-6 justify-self-end">
          <a href={site.loginUrl} className="glass glass-dark inline-flex h-11 max-sm:hidden items-center rounded-full px-5 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint">Log In</a>
          <a
            href={demoUrl}
            className="glass glass-mint inline-flex h-11 items-center gap-2.5 rounded-full px-5 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint max-lg:hidden"
          >
            Request a Demo <ArrowRight size={16} className="glass-arrow" aria-hidden />
          </a>
        </div>
      </header>

      {/* Compact bar once the hero has scrolled away */}
      <AnimatePresence>
        {scrolled && (
          <m.div
            initial={{ y: -64 }}
            animate={{ y: 0 }}
            exit={{ y: -64 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed inset-x-0 top-0 z-40 border-b border-night/10 bg-white text-night"
          >
            <div className="mx-auto flex h-16 max-w-[78rem] items-center gap-3 px-4 sm:px-5 lg:gap-12">
              <a href="#top" aria-label="Learnivora LMS, back to top"><Logo /></a>
              <nav aria-label="Sections" className="hidden gap-8 text-sm lg:flex">
                {nav.map(({ href, label }) => (
                  <a key={href} href={href} aria-current={active === href ? 'location' : undefined} className={`transition-colors hover:text-night ${active === href ? 'text-night' : 'text-night/60'}`}>
                    {label}
                  </a>
                ))}
              </nav>
              <span className="ml-auto flex items-center gap-1 sm:gap-4">
                <a href={site.loginUrl} className="text-sm text-night/70 transition-colors hover:text-night max-sm:hidden">Log in</a>
                <a href={demoUrl} className="rounded-lg bg-night px-3 py-2 text-sm sm:px-4 font-medium whitespace-nowrap text-white transition-colors hover:bg-night/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-deep max-[23rem]:hidden">
                  Request a demo
                </a>
                {menuButton('text-night')}
              </span>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </>
  )
}
