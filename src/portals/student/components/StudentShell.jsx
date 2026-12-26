import { Bell, CalendarCheck, LogOut, Menu } from 'lucide-react'
import { useEffect, useState } from 'react'
import Logo from '../../../landing/Logo'
import { notices, overall, student } from '../data'
import Backdrop from './Backdrop'
import { Drawer, ring } from './ui'

const phoneTabs = ['', '/courses', '/timetable', '/assignments']

export default function StudentShell({ portal, base, path, college, children }) {
  const current = portal.nav.find((item) => item.path === path) ?? (path === '/profile' ? { label: 'My profile' } : null)
  const [panel, setPanel] = useState(null) // 'notices' | 'menu'
  const [unread, setUnread] = useState(true)

  useEffect(() => {
    document.title = `${current?.label ?? 'Not found'}: ${portal.title}, ${college.name}`
  }, [current, portal, college])

  const item = ({ path: to, label, icon: Icon }, className) => (
    <a key={to} href={base + to} aria-current={to === path ? 'page' : undefined} className={`group ${className} ${ring}`}>
      <Icon size={20} strokeWidth={1.7} aria-hidden className="group-aria-[current=page]:text-mint" />
      {label}
    </a>
  )
  const tile = 'flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl py-2.5 text-[11px] text-night/55 hover:bg-night/5 hover:text-night aria-[current=page]:bg-night aria-[current=page]:text-ink'

  return (
    <div className="relative isolate min-h-svh bg-ink text-night lg:pl-24">
      <Backdrop page={path} />

      <aside className="fixed inset-y-0 left-0 z-20 flex w-24 flex-col border-r border-night/8 bg-white max-lg:hidden">
        <a href={base} aria-label="Home" className={`mx-auto mt-4 mb-3 grid size-11 place-items-center rounded-full ${ring}`}>
          <Logo className="[&>span]:sr-only [&>svg]:size-8" />
        </a>
        <nav aria-label="Student menu" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2.5 pb-3">
          {portal.nav.map((n) => item(n, tile))}
        </nav>
        <a href="/login" className={`mx-2.5 mb-3 flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] text-night/55 hover:bg-night/5 ${ring}`}>
          <LogOut size={19} strokeWidth={1.7} aria-hidden /> Sign out
        </a>
      </aside>

      <header className="sticky top-0 z-10 flex h-18 items-center justify-between gap-3 border-b border-night/8 bg-ink/55 px-4 backdrop-blur-xl lg:px-8">
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl font-semibold tracking-tight">{current?.label ?? 'Page not found'}</h1>
          <p className="truncate text-xs text-night/50">{college.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <a href={`${base}/attendance`} className={`flex h-10 items-center gap-2 rounded-full border border-night/8 bg-white px-4 text-sm max-sm:hidden ${ring}`}>
            <CalendarCheck size={16} aria-hidden /> {overall}% attendance
          </a>
          <button type="button" aria-label="Notifications" onClick={() => { setPanel('notices'); setUnread(false) }} className={`relative grid size-10 place-items-center rounded-full border border-night/8 bg-white ${ring}`}>
            <Bell size={18} aria-hidden />
            {unread && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-mint-deep ring-2 ring-white" />}
          </button>
          <a href={`${base}/profile`} aria-label="My profile" className={`grid size-10 place-items-center rounded-full bg-night font-display text-sm text-mint ${ring}`}>{student.initials}</a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 lg:px-8 lg:pt-7 lg:pb-10">{children}</main>

      <nav aria-label="Student menu" className="fixed inset-x-3 bottom-3 z-20 grid grid-cols-5 rounded-3xl border border-night/8 bg-white p-1.5 shadow-[0_12px_32px_-12px_rgb(21_22_26/0.35)] lg:hidden">
        {phoneTabs.map((to) => item(portal.nav.find((n) => n.path === to), tile))}
        <button type="button" onClick={() => setPanel('menu')} className={`${tile} ${ring}`}>
          <Menu size={20} strokeWidth={1.7} aria-hidden /> More
        </button>
      </nav>

      {panel === 'notices' && (
        <Drawer title="Notifications" onClose={() => setPanel(null)}>
          <ul className="divide-y divide-night/8">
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
