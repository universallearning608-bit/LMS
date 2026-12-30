import { Bell, CalendarCheck, LogOut, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import Logo from '../../../landing/Logo'
import { settleExpired } from '../../teacher/services/teacherApi'
import { notices, student } from '../data'
import { useBadges } from '../services/badges'
import { useMyAnnouncements } from './myAnnouncements'
import { useMyAttendance } from './myAttendance'
import { useMyMessages } from './myMessages'
import { preview } from '../../../messaging/model'
import Backdrop from './Backdrop'
import { Drawer, ring } from './ui'

const phoneTabs = ['', '/courses', '/assignments', '/timetable']

const Count = ({ n }) => n > 0 && <span className="absolute -top-2 -right-3 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rotation-2 px-1 text-[10px] leading-none font-bold text-night tabular-nums ring-2 ring-white">{n > 99 ? '99+' : n}<span className="sr-only"> new</span></span>
const MENU_KEY = 'learnivora-student-menu'

/* every page is a fresh load, so the choice is remembered in the browser */
const startsHidden = () => { try { return localStorage.getItem(MENU_KEY) === 'hidden' } catch { return false } }

export default function StudentShell({ portal, base, path, college, children }) {
  const { overall } = useMyAttendance()
  const announced = useMyAnnouncements()
  const chats = useMyMessages()
  const badges = useBadges(path)
  const titles = { '/profile': 'My profile', '/curriculum': 'Curriculum & Syllabus' }
  const current = titles[path] ? { label: titles[path] } : portal.nav.find((item) => item.path === path)
  const [panel, setPanel] = useState(null) // 'notices' | 'menu'
  const [unread, setUnread] = useState(true)
  const [hidden, setHidden] = useState(startsHidden)
  const toggleMenu = () => {
    setHidden(!hidden)
    try { localStorage.setItem(MENU_KEY, hidden ? 'shown' : 'hidden') } catch { /* blocked storage: lasts until the next page */ }
  }

  useEffect(() => { settleExpired() }, [])
  useEffect(() => {
    document.title = `${current?.label ?? 'Not found'}: ${portal.title}, ${college.name}`
  }, [current, portal, college])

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
    <div className={`relative isolate min-h-svh bg-ink text-night ${hidden ? '' : 'lg:pl-24'}`}>
      <Backdrop page={path} />

      <aside id="student-menu" className={`fixed inset-y-0 left-0 z-20 flex w-24 flex-col border-r border-night/8 bg-white max-lg:hidden ${hidden ? 'hidden' : ''}`}>
        <a href={base} aria-label="Home" className={`mx-auto mt-4 mb-3 grid size-11 place-items-center rounded-full ${ring}`}>
          <Logo className="[&>span]:sr-only [&>img]:size-10" />
        </a>
        <nav aria-label="Student menu" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2.5 pb-3">
          {portal.nav.map((n) => item(n, tile))}
        </nav>
        <a href="/login" className={`mx-2.5 mb-3 flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] text-night/55 hover:bg-night/5 ${ring}`}>
          <LogOut size={19} strokeWidth={1.7} aria-hidden /> Sign out
        </a>
      </aside>

      <header className="sticky top-0 z-10 flex h-18 items-center justify-between gap-3 border-b border-night/8 bg-ink/55 px-4 backdrop-blur-xl lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={toggleMenu} aria-controls="student-menu" aria-expanded={!hidden} aria-label={hidden ? 'Show side menu' : 'Hide side menu'} title={hidden ? 'Show side menu' : 'Hide side menu'} className={`grid size-10 shrink-0 place-items-center rounded-full border border-night/8 bg-white hover:border-night/30 max-lg:hidden ${ring}`}>
            {hidden ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-semibold tracking-tight">{current?.label ?? 'Page not found'}</h1>
            <p className="truncate text-xs text-night/50">{college.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href={`${base}/attendance`} className={`flex h-10 items-center gap-2 rounded-full border border-night/8 bg-white px-4 text-sm max-sm:hidden ${ring}`}>
            <CalendarCheck size={16} aria-hidden /> {overall}% attendance
          </a>
          <button type="button" aria-label={`Notifications, ${announced.unread.length} unread announcements`} onClick={() => { setPanel('notices'); setUnread(false) }} className={`relative grid size-10 place-items-center rounded-full border border-night/8 bg-white ${ring}`}>
            <Bell size={18} aria-hidden />
            {(unread || announced.unread.length > 0 || chats.unread > 0) && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-mint-deep ring-2 ring-white" />}
          </button>
          <a href={`${base}/profile`} aria-label="My profile" className={`grid size-10 place-items-center rounded-full bg-night font-display text-sm text-mint ${ring}`}>{student.initials}</a>
        </div>
      </header>

      <main className={`mx-auto w-full ${[''].includes(path) ? 'max-w-[92rem] lg:pb-6!' : 'max-w-6xl'} px-4 pt-5 pb-28 lg:px-8 lg:pt-7 lg:pb-10`}>{children}</main>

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
