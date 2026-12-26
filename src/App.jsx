import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import LandingPage from './landing/LandingPage'

export default function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
        <LandingPage />
      </MotionConfig>
    </LazyMotion>
  )
}
