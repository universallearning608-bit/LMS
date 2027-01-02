import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import { colleges, defaultCollege } from './auth/colleges'
import { tenant } from './portals/teacher/services/tenant'
import LoginPage from './auth/pages/LoginPage'
import DashboardLayout from './components/layout/DashboardLayout'
import LandingPage from './landing/LandingPage'
import admin from './portals/admin/routes'
import student from './portals/student/routes'
import teacher from './portals/teacher/routes'

const portals = { student, teacher, admin }

export default function App() {
  // /login or /login/<college>; an unknown college falls through to the landing page
  const login = window.location.pathname.match(/^\/login(?:\/([\w-]+))?\/?$/)
  const college = login && colleges[login[1] ?? defaultCollege]
  if (college) return <LoginPage college={college} />

  // /student, /teacher and /admin. Dummy routes: anyone can open them until real sign-in protects them.
  const dashboard = window.location.pathname.match(/^\/(student|teacher|admin)(\/[\w-]+)?\/?$/)
  if (dashboard) {
    const [, role, path = ''] = dashboard
    const portal = portals[role]
    const Page = portal.pages[path]
    const Layout = portal.layout ?? DashboardLayout
    const known = portal.nav.some((item) => item.path === path)
    return (
      <Layout portal={portal} base={`/${role}`} path={path} college={tenant}>
        {Page ? <Page /> : <p className="rounded-2xl border border-white/10 bg-night p-5 text-sm text-ink/65">{known ? 'This page is not built yet.' : 'There is no page at this address.'}</p>}
      </Layout>
    )
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
        <LandingPage />
      </MotionConfig>
    </LazyMotion>
  )
}
