import { LazyMotion, MotionConfig, domAnimation, m } from 'framer-motion'
import { ArrowUpRight, Bell, House, LibraryBig, LogOut, Menu, MessagesSquare, PanelLeftClose, PanelLeftOpen, Settings2, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import Logo from '../../../landing/Logo'
import { Drawer, ring } from '../../../components/portal/ui'
import { active, niceDate, nowLocal, riskReasons, toMark } from '../lib/grades'
import { group as classGroup } from '../lib/classes'
import { settleExpired, useData } from '../services/teacherApi'
import { faculty, tenant } from '../services/tenant'
import FeedbackHost from './feedback'

const phoneTabs = ['', '/classes', '/assignments', '/attendance']
/* left out of the menus for now; the page itself still opens by its address */
const hiddenPages = ['/content-bank']
const MENU_KEY = 'learnivora-faculty-menu'

/* the rail: one button per section of the menu; long sections are split into headed lists */
const sections = [
  { group: 'Main', short: 'Home', title: 'Workspace', icon: House, lists: [['My day', ['', '/classes', '/timetable', '/calendar']]] },
  { group: 'Academics', short: 'Teach', title: 'Teaching', icon: LibraryBig, lists: [['Plan and teach', ['/teaching', '/materials', '/independent-courses', '/live-classes']], ['Assess', ['/attendance', '/assignments', '/assessments', '/grades']]] },
  { group: 'Communication', short: 'Connect', title: 'Communication', icon: MessagesSquare, lists: [['Reach students', ['/announcements', '/forum', '/messages']]] },
  { group: 'Management', short: 'Manage', title: 'Management', icon: Settings2, lists: [['Classes and students', ['/class-management', '/students', '/reports']]] },
  { group: 'Account', short: 'Account', title: 'Account', icon: UserRound, lists: [['You', ['/profile', '/settings']]] },
]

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
  const [picked, setPicked] = useState('') // section being browsed; empty follows the page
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

  /* what is waiting, shown beside the page it belongs to */
  const open = data.classes.filter((c) => c.status !== 'archived')
  const waiting = {}
  const add = (to, n) => { if (n) waiting[to] = (waiting[to] ?? 0) + n }
  open.forEach((c) => {
    toMark(c).forEach((x) => add(x.tab === 'assignments' ? '/assignments' : '/assessments', x.count))
    add('/forum', c.posts.filter((p) => p.type === 'discussion' && !p.resolved && !p.replies.length).length)
    add('/students', (c.requests ?? []).filter((r) => r.status === 'pending').length)
  })
  add('/messages', Object.values(data.threads).flat().filter((x) => x.from !== 'me' && !x.read).length)
  const now = nowLocal()
  const upcoming = open.flatMap((c) => c.sessions.filter((x) => x.status !== 'cancelled' && `${x.date}T${x.end}` > now).map((x) => ({ ...x, cls: c }))).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]
  const current = sections.find((x) => x.group === portal.nav.find((n) => n.path === here)?.group) ?? sections[0]
  const section = sections.find((x) => x.group === picked) ?? current
  const pending = (x) => x.lists.some(([, paths]) => paths.some((to) => waiting[to]))
  const browse = (x) => { setPicked(x.group); if (hidden) toggle() }

  const row = (to) => {
    const { label: text, icon: Icon } = portal.nav.find((n) => n.path === to)
    return (
      <li key={to}>
        <a href={base + to} aria-current={to === here ? 'page' : undefined} className={`group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-night/65 transition-colors hover:bg-night/5 hover:text-night aria-[current=page]:bg-night aria-[current=page]:text-ink ${ring}`}>
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-night/5 group-aria-[current=page]:bg-white/12 group-aria-[current=page]:text-mint"><Icon size={15} strokeWidth={1.8} aria-hidden /></span>
          <span className="min-w-0 flex-1 leading-tight">{text}</span>
          {waiting[to] > 0 && <span className="rounded-md bg-mint px-1.5 text-[11px] font-bold text-night tabular-nums">{waiting[to]}<span className="sr-only"> waiting</span></span>}
        </a>
      </li>
    )
  }
  const rail = (x) => {
    const Icon = x.icon
    const on = !hidden && x === section
    return (
      <button key={x.group} type="button" onClick={() => browse(x)} aria-pressed={on} aria-controls="faculty-pages" className={`relative flex w-full flex-col items-center gap-1 rounded-xl py-2.5 text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mint ${on ? 'bg-white text-night' : x === current ? 'bg-white/12 text-ink' : 'text-ink/55 hover:bg-white/8 hover:text-ink'}`}>
        <Icon size={19} strokeWidth={1.8} aria-hidden />{x.short}
        {pending(x) && <span aria-hidden className="absolute top-2 right-3 size-2 rounded-full bg-mint ring-2 ring-night" />}
      </button>
    )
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
          {portal.nav.filter((n) => n.group === group && !hiddenPages.includes(n.path)).map(item)}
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
        <div className={`relative isolate min-h-svh bg-ink text-night print:bg-white ${hidden ? 'lg:pl-[4.75rem]' : 'lg:pl-[18.25rem]'}`}>
          <aside className="fixed inset-y-0 left-0 z-20 flex max-lg:hidden print:hidden">
            <nav aria-label="Sections" className="flex w-[4.75rem] flex-col items-center gap-1 overflow-y-auto bg-night px-2 py-3 text-ink">
              <a href={base} aria-label={`${tenant.name} overview`} className="mb-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-mint"><Crest /></a>
              {sections.slice(0, -1).map(rail)}
              <div className="mt-auto w-full space-y-1">
                {rail(sections.at(-1))}
                <a href="/login" className="flex flex-col items-center gap-1 rounded-xl py-2.5 text-[10px] font-semibold text-ink/55 hover:bg-white/8 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mint"><LogOut size={19} strokeWidth={1.8} aria-hidden />Sign out</a>
              </div>
            </nav>
            <div id="faculty-pages" className={`flex w-[13.5rem] flex-col border-r border-night/10 bg-white ${hidden ? 'hidden' : ''}`}>
              <div className="border-b border-night/8 px-4 py-3.5">
                <p className="truncate font-display text-sm font-bold">{tenant.name}</p>
                <p className="text-xs text-night/50">Faculty portal</p>
              </div>
              <nav aria-label={section.title} className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3">
                <h2 className="px-2 pb-3 font-display text-lg font-bold tracking-tight">{section.title}</h2>
                {section.lists.map(([heading, paths]) => (
                  <div key={heading} className="mb-4">
                    <p className="px-2 pb-1.5 text-[10px] font-bold tracking-wider text-night/40 uppercase">{heading}</p>
                    <ul className="space-y-0.5">{paths.map(row)}</ul>
                  </div>
                ))}
              </nav>
              {upcoming && (
                <a href={`${base}/timetable?class=${upcoming.cls.id}`} className={`m-2.5 rounded-xl border border-night/10 bg-night/[0.025] p-3 transition-colors hover:border-night/30 ${ring}`}>
                  <span className="flex items-center justify-between text-[10px] font-bold tracking-wider text-night/45 uppercase">Next class <ArrowUpRight size={13} aria-hidden /></span>
                  <span className="mt-1 block truncate text-[13px] font-bold">{upcoming.cls.subject}</span>
                  <span className="block truncate text-xs text-night/55">{upcoming.date === now.slice(0, 10) ? 'Today' : niceDate(upcoming.date)}, {upcoming.start} · {classGroup(upcoming.cls)}</span>
                </a>
              )}
              <div className="border-t border-night/8 px-4 py-2.5"><Logo className="text-night/45 [&>span]:text-xs [&>img]:size-5" /></div>
            </div>
          </aside>

          <header className="sticky top-0 z-10 flex h-18 items-center justify-between gap-3 border-b border-night/8 bg-ink/70 px-4 backdrop-blur-xl lg:px-8 print:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={toggle} aria-controls="faculty-pages" aria-expanded={!hidden} aria-label={hidden ? 'Show side menu' : 'Hide side menu'} className={`grid size-10 shrink-0 place-items-center rounded-full border border-night/8 bg-white max-lg:hidden ${ring}`}>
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
