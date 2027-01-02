/* Sign-in. startSession runs before the portals are loaded, because they read the names below as they load. */
import { colleges, defaultCollege } from '../auth/colleges'
import { student } from '../portals/student/data'
import { educators, faculty, tenant } from '../portals/teacher/services/tenant'
import { account, call, server } from './client'

const initials = (name) => name.split(/\s+/).filter((w) => !/\.$/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
const portalOf = () => window.location.pathname.match(/^\/(student|teacher|admin)(\/|$)/)?.[1]

/* Returns false when the browser is being sent to another page. */
export async function startSession() {
  if (!server) return true
  const portal = portalOf()
  const login = /^\/login(\/|$)/.test(window.location.pathname)
  if (!portal && !login) return true

  const { data: { session } } = await server.auth.getSession()
  if (!session) {
    if (login) return true
    window.location.replace('/login')
    return false
  }
  const me = await call('lms_me')
  if (!me || me.status !== 'active') {
    await server.auth.signOut()
    if (login) return true
    window.location.replace('/login')
    return false
  }
  if (portal !== me.role) {
    window.location.replace(`/${me.role}`)
    return false
  }

  Object.assign(account, { id: me.id, role: me.role })
  Object.assign(tenant, { id: me.college.id, ...(colleges[me.college.id] ?? { initials: initials(me.college.name), logo: null, colour: colleges[defaultCollege].colour }), name: me.college.name })
  educators.length = 0 // the sample teachers; the real ones arrive with the classes
  if (me.role === 'teacher') {
    Object.assign(faculty, { id: me.id, name: me.name, initials: initials(me.name), designation: me.designation, employeeId: me.register, email: me.email, department: me.department, subjects: [] })
  }
  if (me.role === 'student') {
    Object.assign(student, {
      name: me.name, first: me.name.split(' ')[0], initials: initials(me.name), register: me.register, email: me.email, phone: me.phone, advisor: '',
      programme: me.programme, semester: me.semester && `Semester ${me.semester}`, section: me.section && `Section ${me.section}`,
    })
  }

  /* every "Sign out" in the portals is a link to the sign-in page */
  document.addEventListener('click', async (e) => {
    if (!e.target.closest?.('a[href="/login"]')) return
    e.preventDefault()
    await server.auth.signOut()
    window.location.href = '/login'
  }, true)
  return true
}

/* Signs in and opens the person's own portal. Throws an Error with a message to show. */
export async function signIn(email, password) {
  const { error } = await server.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.code === 'invalid_credentials' ? 'The email or password is not right.' : 'Sign-in did not work. Check your connection and try again.')
  const me = await call('lms_me')
  if (!me || me.status !== 'active') {
    await server.auth.signOut()
    throw new Error(me ? 'Your account is not active. Ask your college office.' : 'Your account is not set up yet. Ask your college office.')
  }
  window.location.href = `/${me.role}`
}
