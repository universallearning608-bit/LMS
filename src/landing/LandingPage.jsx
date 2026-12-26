import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect } from 'react'
import CoreFeatures from './sections/CoreFeatures'
import Overview from './sections/Overview'
import Predictive from './sections/Predictive'
import WhyStack from './sections/WhyStack'
import Footer from './sections/Footer'
import Hero from './sections/Hero'
import Impact from './sections/Impact'
import Intelligence from './sections/Intelligence'

export default function LandingPage() {
  // eased wheel and link scrolling; Lenis stays instant when reduced motion is set
  useEffect(() => {
    const lenis = new Lenis({ autoRaf: true, lerp: 0.12 })
    // take over in-page links, otherwise the browser jumps to the target before Lenis eases there
    const onClick = (event) => {
      const hash = event.target.closest('a[href^="#"]')?.getAttribute('href')
      if (!hash || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      window.history.pushState(null, '', hash)
      lenis.scrollTo(hash)
    }
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('click', onClick)
      lenis.destroy()
    }
  }, [])

  // lets the light on .glass buttons and .lit cards follow the cursor
  useEffect(() => {
    const onMove = (event) => {
      const button = event.target.closest?.('.glass, .lit')
      if (!button) return
      const box = button.getBoundingClientRect()
      button.style.setProperty('--mx', `${event.clientX - box.left}px`)
      button.style.setProperty('--my', `${event.clientY - box.top}px`)
    }
    document.addEventListener('pointermove', onMove, { passive: true })
    return () => document.removeEventListener('pointermove', onMove)
  }, [])

  return (
    <>
      <main>
        <Hero />
        <Impact />
        <Intelligence />
        <Overview />
        <CoreFeatures />
        <Predictive />
        <WhyStack />
      </main>
      <Footer />
    </>
  )
}
