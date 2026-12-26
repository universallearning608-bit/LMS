import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import { colleges, defaultCollege } from './auth/colleges'
import LoginPage from './auth/pages/LoginPage'
import LandingPage from './landing/LandingPage'

export default function App() {
  // /login or /login/<college>; an unknown college falls through to the landing page
  const login = window.location.pathname.match(/^\/login(?:\/([\w-]+))?\/?$/)
  const college = login && colleges[login[1] ?? defaultCollege]
  if (college) return <LoginPage college={college} />

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
        <LandingPage />
      </MotionConfig>
    </LazyMotion>
  )
}
