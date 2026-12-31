import { Award, Bell, LogOut, Menu, MessageCircle, Search, UserRound, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Logo from '../../../landing/Logo'
import { settleExpired } from '../../teacher/services/teacherApi'
import { notices, student } from '../data'
import { useBadges } from '../services/badges'
import { useMyAnnouncements } from './myAnnouncements'
import { useMyAttendance } from './myAttendance'
import { useMyMessages } from './myMessages'
import { classLink, useMyClasses } from '../services/learning'
import { canSee } from '../../../courses/model'
import { useCourses } from '../../../courses/store'
import { defaultCollege } from '../../../auth/colleges'
import { preview } from '../../../messaging/model'
import Backdrop from './Backdrop'
import { Drawer, ring } from './ui'

const phoneTabs = ['', '/courses', '/assignments', '/timetable']

const Count = ({ n }) => n > 0 && <span className="absolute -top-2 -right-3 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rotation-2 px-1 text-[10px] leading-none font-bold text-night tabular-nums ring-2 ring-white">{n > 99 ? '99+' : n}<span className="sr-only"> new</span></span>
/* Every page stays in view, in three groups a student can learn at a glance. */
const groups = [
  { label: 'Learn', pages: ['', '/courses', '/course-gallery', '/live-classes', '/diary', '/discussions'] },
  { label: 'Assess', pages: ['/assignments', '/exams', '/results'] },
  { label: 'Campus', pages: ['/timetable', '/attendance', '/announcements', '/fees'] },
]
/* these pages have no heading of their own */
const untitled = ['/discussions', '/assignments', '/attendance', '/announcements', '/messages', '/certificates', '/fees', '/exams']

const Pill = ({ n }) => n > 0 && <span className="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rotation-2 px-1 text-[10px] leading-none font-bold text-night tabular-nums">{n > 99 ? '99+' : n}<span className="sr-only"> new</span></span>
const round = `relative grid size-10 shrink-0 place-items-center rounded-full hover:bg-night/6 aria-[current=page]:bg-night aria-[current=page]:text-ink ${ring}`
const panelBox = 'absolute top-full z-30 mt-3 rounded-3xl border border-night/8 bg-white shadow-[0_28px_60px_-28px_rgb(21_22_26/0.45)]'

/* search every page, class and course from one place; opens with Ctrl or Cmd + K */
function JumpTo({ base, portal, classes, onClose }) {
  const { courses } = useCourses()
  const [text, setText] = useState('')
  const box = useRef(null)
  useEffect(() => { box.current.showModal() }, [])
  const all = [
    ...portal.nav.map((n) => ({ href: base + n.path, title: n.label, kind: 'Page' })),
    ...classes.map(({ cls }) => ({ href: classLink(cls, 'overview'), title: cls.subject, kind: 'Class' })),
    ...courses.filter((c) => canSee(c, defaultCollege)).map((c) => ({ href: `${base}/course-gallery?course=${c.id}`, title: c.live.title, kind: 'Course' })),
  ]
  const found = all.filter((x) => `${x.title} ${x.kind}`.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 8)
  return (
    <dialog ref={box} onClose={onClose} onClick={(e) => e.target === box.current && onClose()} aria-label="Search"
      className="m-auto mt-24 w-[36rem] max-w-[92vw] overflow-hidden rounded-3xl bg-white text-night backdrop:bg-night/45">
      <form onSubmit={(e) => { e.preventDefault(); if (found[0]) window.location.assign(found[0].href) }} className="flex items-center gap-3 border-b border-night/8 px-5">
        <Search size={18} aria-hidden className="text-night/45" />
        <input autoFocus aria-label="Search pages, classes and courses" placeholder="Search pages, classes and courses" value={text} onChange={(e) => setText(e.target.value)} className="h-14 w-full bg-transparent outline-none" />
      </form>
      <ul className="max-h-[50svh] overflow-y-auto p-2">
        {found.map((x) => <li key={x.href}><a href={x.href} className={`flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-sm hover:bg-night/5 ${ring}`}><span className="font-medium">{x.title}</span><span className="text-xs text-night/45">{x.kind}</span></a></li>)}
        {!found.length && <li className="px-3 py-6 text-center text-sm text-night/55">Nothing matches that.</li>}
      </ul>
    </dialog>
  )
}

export default function StudentShell({ portal, base, path, college, children }) {
  const { overall } = useMyAttendance()
  const announced = useMyAnnouncements()
  const chats = useMyMessages()
  const badges = useBadges(path)
  const titles = { '/profile': 'My profile', '/curriculum': 'Curriculum & Syllabus' }
  const current = titles[path] ? { label: titles[path] } : portal.nav.find((item) => item.path === path)
  const [panel, setPanel] = useState(null) // 'notices' | 'menu'
  const [unread, setUnread] = useState(true)
  const classes = useMyClasses()
  const [menu, setMenu] = useState(false) // the account menu
  const [jump, setJump] = useState(false)
  const bar = useRef(null)
  useEffect(() => {
    const keys = (e) => {
      if (e.key === 'Escape') setMenu(false)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setMenu(false); setJump(true) }
    }
    const outside = (e) => { if (!bar.current.contains(e.target)) setMenu(false) }
    window.addEventListener('keydown', keys)
    document.addEventListener('pointerdown', outside)
    return () => { window.removeEventListener('keydown', keys); document.removeEventListener('pointerdown', outside) }
  }, [])
  const page = (to) => portal.nav.find((n) => n.path === to)

  const item = ({ path: to, label, icon: Icon }, className) => (
    <a key={to} href={base + to} aria-current={to === path ? 'page' : undefined} className={`group ${className} ${ring}`}>
      <span className="relative">
        <Icon size={20} strokeWidth={1.7} aria-hidden className="group-aria-[current=page]:text-mint" />
        <Count n={badges[to]} />
      </span>
      {label}
    </a>
  )
  const tile = 'flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl py-2.5 text-[11px] text-night/55 hover:bg-night/5 hover:text-night aria-[current=page]:bg-night aria-[current=page]:text-ink'

  return (
    <div className="relative isolate min-h-svh bg-ink text-night">
      <Backdrop page={path} />

      <header className="z-30 border-b border-night/8 bg-white max-lg:sticky max-lg:top-0 lg:relative">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 lg:gap-3 lg:px-8">
          <a href={base} aria-label="Home" className={`mr-auto flex min-w-0 items-center gap-2.5 rounded-full lg:mr-0 lg:w-56 ${ring}`}>
            <Logo className="[&>span]:sr-only [&>img]:size-10" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-base font-bold tracking-tight">{college.name}</span>
              <span className="block truncate text-xs text-night/50">Powered by Learnivora</span>
            </span>
          </a>

          <button type="button" onClick={() => { setMenu(false); setJump(true) }} aria-label="Search" className={`flex h-10 shrink-0 items-center gap-2.5 rounded-full text-sm text-night/50 max-sm:w-10 max-sm:justify-center sm:bg-night/5 sm:px-4 sm:hover:bg-night/8 lg:min-w-0 lg:flex-1 lg:shrink ${ring}`}>
            <Search size={17} aria-hidden /> <span className="truncate max-sm:hidden">Search classes, courses and pages</span> <kbd className="ml-auto rounded-md bg-white px-1.5 py-0.5 font-body text-[11px] max-lg:hidden">⌘K</kbd>
          </button>

          <a href={`${base}/messages`} aria-label={`Messages, ${chats.unread} unread`} aria-current={path === '/messages' ? 'page' : undefined} className={`${round} max-sm:hidden`}>
            <MessageCircle size={19} strokeWidth={1.7} aria-hidden />
            <span className="absolute -top-0.5 -right-0.5"><Pill n={badges['/messages']} /></span>
          </a>
          <button type="button" aria-label={`Notifications, ${announced.unread.length} unread announcements`} onClick={() => { setMenu(false); setPanel('notices'); setUnread(false) }} className={round}>
            <Bell size={19} strokeWidth={1.7} aria-hidden />
            {(unread || announced.unread.length > 0 || chats.unread > 0) && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-mint-deep ring-2 ring-white" />}
          </button>
          <div ref={bar} className="relative">
            <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Account menu" className={`grid size-10 place-items-center rounded-full bg-night font-display text-sm text-mint ${ring}`}>{student.initials}</button>
            {menu && (
              <div className={`${panelBox} right-0 w-64 p-2`}>
                <p className="px-3 py-2 text-sm font-semibold">{student.name}<span className="block text-xs font-normal text-night/50">{student.register}</span></p>
                <ul className="border-t border-night/8 pt-1">
                  {[['/profile', 'My profile', UserRound], ['/certificates', 'Certificates', Award], ['/fees', 'Fees', Wallet]].map(([to, label, Icon]) => (
                    <li key={to}><a href={base + to} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm hover:bg-night/5 ${ring}`}><Icon size={17} strokeWidth={1.7} aria-hidden /> {label}</a></li>
                  ))}
                  <li className="mt-1 border-t border-night/8 pt-1"><a href="/login" className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm hover:bg-night/5 ${ring}`}><LogOut size={17} strokeWidth={1.7} aria-hidden /> Sign out</a></li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav aria-label="Student menu" className="sticky top-0 z-20 h-16 border-b border-night/8 bg-white shadow-[0_10px_24px_-22px_rgb(21_22_26/0.5)] max-lg:hidden">
        <div className="mx-auto flex h-full max-w-6xl items-stretch overflow-x-auto px-6">
          {groups.map((g, i) => (
            <ul key={g.label} aria-label={g.label} className={`relative flex items-stretch ${i ? 'pl-2 before:absolute before:inset-y-4 before:left-0 before:w-px before:bg-night/10' : ''} ${i < groups.length - 1 ? 'pr-2' : ''}`} style={{ flex: `${g.pages.length} 0 auto` }}>
              {g.pages.map((to) => {
                const { label, icon: Icon } = page(to)
                const on = to === path
                return (
                  <li key={to} className="flex flex-1">
                    <a href={base + to} aria-current={on ? 'page' : undefined} className={`group relative flex flex-1 flex-col items-center justify-center gap-1.5 px-1.5 text-xs whitespace-nowrap transition-colors duration-200 ${on ? 'font-semibold text-night' : 'font-medium text-night/55 hover:text-night'} ${ring} focus-visible:-outline-offset-4`}>
                      <span className="relative">
                        <Icon size={20} strokeWidth={on ? 2.2 : 1.6} aria-hidden />
                        <span className="absolute -top-2 left-3.5 rounded-full ring-2 ring-white"><Pill n={badges[to]} /></span>
                      </span>
                      {label}
                      <span aria-hidden className={`absolute inset-x-2 bottom-0 h-0.5 bg-night transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-none ${on ? '' : 'scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-20'}`} />
                    </a>
                  </li>
                )
              })}
            </ul>
          ))}
        </div>
      </nav>

      <main className={`mx-auto w-full ${[''].includes(path) ? 'max-w-[92rem] lg:pb-6!' : 'max-w-6xl'} px-4 pt-5 pb-28 lg:px-8 lg:pt-7 lg:pb-10`}>
        <h1 className={untitled.includes(path) || !current ? 'mb-4 font-display text-2xl font-bold tracking-tight' : 'sr-only'}>{current?.label ?? 'Page not found'}</h1>
        {children}
      </main>

      {jump && <JumpTo base={base} portal={portal} classes={classes} onClose={() => setJump(false)} />}

      <nav aria-label="Student menu" className="fixed inset-x-3 bottom-3 z-20 grid grid-cols-5 rounded-3xl border border-night/8 bg-white p-1.5 shadow-[0_12px_32px_-12px_rgb(21_22_26/0.35)] lg:hidden">
        {phoneTabs.map((to) => item(portal.nav.find((n) => n.path === to), tile))}
        <button type="button" onClick={() => setPanel('menu')} className={`${tile} ${ring}`}>
          <span className="relative"><Menu size={20} strokeWidth={1.7} aria-hidden /><Count n={portal.nav.filter((n) => !phoneTabs.includes(n.path)).reduce((sum, n) => sum + (badges[n.path] ?? 0), 0)} /></span> More
        </button>
      </nav>

      {panel === 'notices' && (
        <Drawer title="Notifications" onClose={() => setPanel(null)}>
          <ul className="divide-y divide-night/8">
            {chats.list.filter((t) => t.unread).map((t) => (
              <li key={t.key} className="py-3.5">
                <a href={`${base}/messages?to=${t.key}`} className={`block ${ring}`}>
                  <p className="text-sm font-semibold">{t.unread} new message{t.unread > 1 ? 's' : ''} from {t.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-night/65">{preview(t.last)}</p>
                </a>
              </li>
            ))}
            {announced.unread.map(({ c, p }) => (
              <li key={p.id} className="py-3.5">
                <a href={`${base}/announcements?item=${p.id}`} className={`block ${ring}`}>
                  <p className="text-xs font-semibold text-night/50">{p.priority === 'Normal' ? 'New announcement' : p.priority}, {c.subject}</p>
                  <p className="text-sm font-semibold">{p.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-night/65">{p.body}</p>
                </a>
              </li>
            ))}
            {notices.map((n) => (
              <li key={n.id} className="py-3.5">
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-sm text-night/65">{n.body}</p>
                <p className="mt-1 text-xs text-night/45">{n.time}</p>
              </li>
            ))}
          </ul>
        </Drawer>
      )}
      {panel === 'menu' && (
        <Drawer title="All pages" onClose={() => setPanel(null)}>
          <nav className="grid grid-cols-3 gap-2">{portal.nav.map((n) => item(n, `${tile} border border-night/8 py-4`))}</nav>
          <a href="/login" className="mt-4 flex items-center justify-center gap-2 py-2 text-sm text-night/65"><LogOut size={16} aria-hidden /> Sign out</a>
        </Drawer>
      )}
    </div>
  )
}
