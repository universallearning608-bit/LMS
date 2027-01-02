import { ArrowRight, Eye, EyeOff, GraduationCap, Presentation, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import CourseWall from '../../landing/CourseWall'
import Logo from '../../landing/Logo'
import Notch from '../../landing/Notch'
import { server } from '../../server/client'
import { signIn } from '../../server/session'

/*
 * Sign-in page, in the landing page's frame. With a server it signs people in by email and opens their portal.
 * Without one (see server/client.js) it is a demo: nothing typed here is sent or stored.
 */
const field =
  'mt-2 h-12 w-full rounded-full border border-white/12 bg-white/6 px-5 text-base text-ink placeholder:text-ink/35 ' +
  'transition-colors focus:border-(--college) focus:bg-white/8 focus:outline-none aria-invalid:border-danger'
const ring = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--college)'

/* mint gradient for the words that carry the headline, as on the landing page */
const accent = 'bg-linear-to-r from-mint via-aqua to-mint-deep bg-clip-text pb-[0.08em] text-transparent'

function Crest({ college }) {
  if (college.logo) return <img src={college.logo} alt="" className="size-9 shrink-0 object-contain" />
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-night font-display text-xs text-(--college)">
      {college.initials}
    </span>
  )
}

/* demo shortcuts to each dashboard, to be removed when real sign-in sends people there by role */
const demoLogins = [
  { label: 'Student', href: '/student', icon: GraduationCap },
  { label: 'Faculty', href: '/teacher', icon: Presentation },
  { label: 'Admin', href: '/admin', icon: ShieldCheck },
]

export default function LoginPage({ college }) {
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [left, setLeft] = useState({}) // fields the person has moved out of
  const [notice, setNotice] = useState('')

  useEffect(() => {
    document.title = `Sign in: ${college.name}`
  }, [college])

  const [busy, setBusy] = useState(false)

  const idError = server
    ? (/^\S+@\S+\.\S+$/.test(id.trim()) ? '' : 'Enter your college email.')
    : !id.trim() ? 'Enter your register number, staff ID or college email.' : ''
  const passwordError = !password ? 'Enter your password.' : ''
  const valid = !idError && !passwordError

  const submit = async (event) => {
    event.preventDefault()
    if (!valid || busy) return
    setPassword('')
    setLeft({})
    if (server) {
      setBusy(true)
      setNotice('')
      try { await signIn(id.trim(), password) } catch (e) { setNotice(e.message); setBusy(false) }
      return
    }
    setNotice('This is a demo page, so sign-in is not connected yet.')
  }

  const error = (name, message) =>
    left[name] && message && (
      <p id={`${name}-error`} className="mt-2 px-5 text-sm text-danger">{message}</p>
    )

  return (
    <div className="min-h-svh bg-ink p-3 max-sm:p-0" style={{ '--college': college.colour }}>
      <div className="relative flex min-h-[calc(100svh-1.5rem)] flex-col overflow-hidden rounded-[24px] bg-bg text-ink max-sm:min-h-svh max-sm:rounded-none">
        <CourseWall />
        {/* a little more shade than the hero, so the form stays the clearest thing on screen */}
        <div aria-hidden className="absolute inset-0 bg-bg/40 max-lg:bg-bg/70" />

        <header className="relative flex h-16 justify-center max-sm:h-20">
          <Notch className="h-16 max-sm:h-20" glow>
            <p className="flex h-full items-center gap-3 pb-1 text-night max-sm:text-ink">
              <Crest college={college} />
              <span className="text-sm font-semibold tracking-[0.22em] whitespace-nowrap uppercase max-sm:tracking-[0.16em]">{college.name}</span>
            </p>
          </Notch>
        </header>

        <main className="relative mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-6 px-4 py-6 lg:grid-cols-[1fr_26rem] lg:gap-16 lg:px-10">
          <div className="text-center lg:text-left">
            <h1 className="font-display text-[2rem] leading-[1.12] tracking-[-0.01em] text-balance lg:text-[3.5rem]">
              Welcome back to <span className={accent}>{college.name}.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink/70 lg:mx-0 lg:mt-5 lg:text-[17px]">
              Your classes, assignments, attendance and results, in one place for <span className="font-medium text-mint">students and staff</span>.
            </p>
          </div>

          <div className="mx-auto w-full max-w-[26rem] rounded-[22px] border border-white/12 bg-night/80 p-6 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] backdrop-blur-xl max-sm:p-5">
            <h2 className="font-display text-2xl">Sign in</h2>

            <form noValidate onSubmit={submit} className="mt-5">
              <label htmlFor="id" className="block text-sm text-ink/80">{server ? 'College email' : 'Register number, staff ID or email'}</label>
              <input
                id="id"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={college.emailExample}
                value={id}
                onChange={(e) => { setId(e.target.value); setNotice('') }}
                onBlur={() => setLeft((s) => ({ ...s, id: true }))}
                aria-invalid={Boolean(left.id && idError)}
                aria-describedby={left.id && idError ? 'id-error' : undefined}
                className={field}
              />
              {error('id', idError)}

              <div className="mt-4 flex items-baseline justify-between gap-3">
                <label htmlFor="password" className="text-sm text-ink/80">Password</label>
                <button type="button" onClick={() => setNotice('Ask your college office to reset your password.')} className={`text-sm font-medium text-(--college) underline-offset-4 hover:underline ${ring}`}>
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={shown ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setNotice('') }}
                  onBlur={() => setLeft((s) => ({ ...s, password: true }))}
                  aria-invalid={Boolean(left.password && passwordError)}
                  aria-describedby={left.password && passwordError ? 'password-error' : undefined}
                  className={`${field} pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setShown((s) => !s)}
                  aria-label={shown ? 'Hide password' : 'Show password'}
                  aria-pressed={shown}
                  className="absolute right-1 bottom-0 grid size-12 place-items-center rounded-full text-ink/55 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--college)"
                >
                  {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                </button>
              </div>
              {error('password', passwordError)}

              {!server && (
                <label className="mt-4 flex items-center gap-2.5 text-sm text-ink/70">
                  <input type="checkbox" className="size-4 accent-(--college)" />
                  Keep me signed in on this device
                </label>
              )}

              <button
                type="submit"
                disabled={!valid || busy}
                className={`glass glass-mint mt-5 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-semibold disabled:pointer-events-none disabled:opacity-45 ${ring}`}
              >
                {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} className="glass-arrow" aria-hidden />
              </button>
              <p role="status" className="text-sm text-ink/70 not-empty:mt-4">{notice}</p>
            </form>

            {!server && <div className="mt-5 border-t border-white/10 pt-4">
              <p className="text-center text-sm text-ink/55">Demo logins</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {demoLogins.map(({ label, href, icon: Icon }) => (
                  <a key={href} href={href} className={`glass glass-dark inline-flex h-11 items-center justify-center gap-1.5 rounded-full text-sm font-medium ${ring}`}>
                    <Icon size={16} aria-hidden /> {label}
                  </a>
                ))}
              </div>
            </div>}

            <p className="mt-5 border-t border-white/10 pt-4 text-center text-sm text-ink/55">
              Can’t sign in? Contact your college’s IT help desk.
            </p>
          </div>
        </main>

        <footer className="relative flex justify-center">
          <Notch edge="bottom" className="h-14">
            <p className="flex h-full items-center gap-2 pt-1 text-xs whitespace-nowrap text-night/60 max-sm:text-ink/60">
              Powered by <Logo className="text-night max-sm:text-ink [&>span]:text-sm [&>img]:size-7" />
            </p>
          </Notch>
        </footer>
      </div>
    </div>
  )
}
