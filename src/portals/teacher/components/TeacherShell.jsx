import { LazyMotion, MotionConfig, domAnimation, m } from 'framer-motion'
import { Bell, LogOut, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import Logo from '../../../landing/Logo'
import { Drawer, ring } from '../../../components/portal/ui'
import { active, riskReasons, toMark } from '../lib/grades'
import { settleExpired, useData } from '../services/teacherApi'
import { faculty, tenant } from '../services/tenant'
import FeedbackHost from './feedback'

const phoneTabs = ['', '/classes', '/assignments', '/attendance']
const MENU_KEY = 'learnivora-faculty-menu'

function Crest() {
  return tenant.logo
    ? <img src={tenant.logo} alt="" className="size-10 shrink-0 object-contain" />
    : <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-2xl font-display text-sm font-bold text-night" style={{ background: tenant.colour }}>{tenant.initials}</span>
}

export default function TeacherShell({ portal, base, path, children }) {
  const data = useData()
  const [panel, setPanel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(MENU_KEY) === 'hidden' } catch { return false } })
  const label = portal.nav.find((n) => n.path === path)?.label ?? (path === '/class' ? 'Class workspace' : path === '/questions' ? 'Question bank' : path === '/create-class' ? 'Create class' : 'Page not found')
  const here = path === '/class' || path === '/create-class' ? '/classes' : path === '/questions' ? '/assessments' : path

  useEffect(() => { document.title = `${label}: ${portal.title}, ${tenant.name}` }, [label, portal])
  /* stands in for the wait a real request will have */
  useEffect(() => { settleExpired() }, [])
  useEffect(() => { const t = setTimeout(() => setLoading(false), 250); return () => clearTimeout(t) }, [])

  const toggle = () => {
    setHidden(!hidden)
    try { localStorage.setItem(MENU_KEY, hidden ? 'shown' : 'hidden') } catch { /* lasts until the next page */ }
  }

  const notices = data.classes.filter((c) => c.status !== 'archived').flatMap((c) => {
    const url = (tab) => `${base}/class?id=${c.id}&tab=${tab}`
    const risk = active(c).filter((s) => riskReasons(c, s.id).length).length
    const queries = c.posts.filter((p) => p.type === 'discussion' && !p.resolved && !p.replies.length).length
    const joining = (c.requests ?? []).filter((r) => r.status === 'pending').length
    return [
      ...(joining ? [{ key: `${c.id}j`, href: `${base}/students?view=requests`, title: `${joining} request${joining > 1 ? 's' : ''} to join`, body: c.subject }] : []),
      ...(data.profile.prefs.submissions ? toMark(c).map((x) => ({ key: x.id, href: url(x.tab), title: `${x.count} to mark: ${x.title}`, body: c.subject })) : []),
      ...(data.profile.prefs.queries && queries ? [{ key: `${c.id}q`, href: url('forum'), title: `${queries} unanswered question${queries > 1 ? 's' : ''}`, body: c.subject }] : []),
      ...(data.profile.prefs.attendance && risk ? [{ key: `${c.id}r`, href: url('performance'), title: `${risk} students need support`, body: c.subject }] : []),
    ]
  })

  if (data.profile.prefs.queries) {
    for (const [id, list] of Object.entries(data.threads)) {
      const unread = list.filter((x) => x.from !== 'me' && !x.read).length
      const who = unread && data.classes.flatMap((c) => c.students).find((s) => s.id === id)
      if (who) notices.push({ key: `m${id}`, href: `${base}/messages?to=${id}`, title: `${unread} new message${unread > 1 ? 's' : ''}`, body: who.name })
    }
  }

  const item = ({ path: to, label: text, icon: Icon }) => (
    <a key={to} href={base + to} aria-current={to === here ? 'page' : undefined} className="group flex items-center gap-3 rounded-full px-3.5 py-1.5 text-sm text-ink/65 hover:bg-white/8 hover:text-ink aria-[current=page]:bg-white/12 aria-[current=page]:font-medium aria-[current=page]:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mint">
      <Icon size={17} strokeWidth={1.8} aria-hidden className="group-aria-[current=page]:text-mint" />{text}
    </a>
  )
  const signOut = (
    <a href="/login" className="flex items-center gap-3 rounded-full px-3.5 py-1.5 text-sm text-ink/65 hover:bg-white/8 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mint">
      <LogOut size={17} strokeWidth={1.8} aria-hidden />Sign out
    </a>
  )
  const menu = (
    <>
      {[...new Set(portal.nav.map((n) => n.group))].map((group) => (
        <div key={group} className="mb-2">
          <p className="px-3.5 pb-1 text-[11px] font-semibold tracking-wider text-ink/35 uppercase">{group}</p>
          {portal.nav.filter((n) => n.group === group).map(item)}
          {group === 'Account' && signOut}
        </div>
      ))}
    </>
  )
  const brand = (
    <div className="flex items-center gap-3">
      <Crest />
      <div className="min-w-0"><p className="truncate font-display text-sm font-semibold">{tenant.name}</p><p className="text-xs text-ink/50">Faculty portal</p></div>
    </div>
  )
  const tile = 'flex flex-col items-center gap-1 rounded-2xl py-2 text-center text-[11px] leading-tight text-night/55 aria-[current=page]:bg-night aria-[current=page]:text-ink'

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        <div className={`relative isolate min-h-svh bg-ink text-night print:bg-white ${hidden ? '' : 'lg:pl-60'}`}>
          <aside id="faculty-menu" className={`fixed inset-y-0 left-0 z-20 flex w-60 flex-col bg-night text-ink max-lg:hidden print:hidden ${hidden ? 'hidden' : ''}`}>
            <div className="px-4 py-3">{brand}</div>
            <nav aria-label="Faculty menu" className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">{menu}</nav>
            <div className="border-t border-white/8 px-5 py-3"><Logo className="text-ink/45 [&>span]:text-xs [&>img]:size-6" /></div>
          </aside>

          <header className="sticky top-0 z-10 flex h-18 items-center justify-between gap-3 border-b border-night/8 bg-ink/70 px-4 backdrop-blur-xl lg:px-8 print:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={toggle} aria-controls="faculty-menu" aria-expanded={!hidden} aria-label={hidden ? 'Show side menu' : 'Hide side menu'} className={`grid size-10 shrink-0 place-items-center rounded-full border border-night/8 bg-white max-lg:hidden ${ring}`}>
                {hidden ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-xl font-semibold tracking-tight">{label}</h1>
                <p className="truncate text-xs text-night/50">{tenant.name}, {tenant.academicYear}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label={`Notifications (${notices.length})`} onClick={() => setPanel('notices')} className={`relative grid size-10 place-items-center rounded-full border border-night/8 bg-white ${ring}`}>
                <Bell size={18} aria-hidden />
                {notices.length > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-mint-deep ring-2 ring-white" />}
              </button>
              <a href={`${base}/profile`} aria-label="My profile" className={`grid size-10 place-items-center rounded-full bg-night font-display text-sm text-mint ${ring}`}>{faculty.initials}</a>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 lg:px-8 lg:pt-7 lg:pb-10">
            {loading
              ? <div role="status" aria-label="Loading" className="animate-pulse space-y-3"><div className="h-22 rounded-3xl bg-night/8" /><div className="h-40 rounded-3xl bg-night/5" /><div className="h-40 rounded-3xl bg-night/5" /></div>
              : <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{children}</m.div>}
          </main>

          <nav aria-label="Faculty shortcuts" className="fixed inset-x-3 bottom-3 z-20 grid grid-cols-5 rounded-3xl border border-night/8 bg-white p-1.5 shadow-[0_12px_32px_-12px_rgb(21_22_26/0.35)] lg:hidden print:hidden">
            {phoneTabs.map((to) => { const n = portal.nav.find((x) => x.path === to); const Icon = n.icon; return <a key={to} href={base + to} aria-current={to === here ? 'page' : undefined} className={tile}><Icon size={20} aria-hidden />{n.short ?? n.label}</a> })}
            <button type="button" onClick={() => setPanel('menu')} className={tile}><Menu size={20} aria-hidden /> More</button>
          </nav>

          {panel === 'notices' && (
            <Drawer title="Notifications" onClose={() => setPanel(null)}>
              <ul className="divide-y divide-night/8">
                {notices.map((n) => <li key={n.key}><a href={n.href} className={`block py-3.5 ${ring}`}><span className="block text-sm font-semibold">{n.title}</span><span className="text-sm text-night/60">{n.body}</span></a></li>)}
                {!notices.length && <li className="py-6 text-sm text-night/55">You are all caught up.</li>}
              </ul>
            </Drawer>
          )}
          {panel === 'menu' && (
            <Drawer title="Menu" onClose={() => setPanel(null)}>
              <div className="rounded-3xl bg-night p-3 text-ink"><div className="mb-3 p-1">{brand}</div>{menu}</div>
            </Drawer>
          )}
          <FeedbackHost />
        </div>
      </MotionConfig>
    </LazyMotion>
  )
}
