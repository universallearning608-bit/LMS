import { LazyMotion, MotionConfig, domAnimation, m } from 'framer-motion'
import { Bell, ChevronDown, LogOut, Menu, Search, ShieldCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ring } from '../../../components/portal/ui'
import Logo from '../../../landing/Logo'
import FeedbackHost from '../../teacher/components/feedback'
import { tenant } from '../../teacher/services/tenant'
import { levelOf, ROLES, update, useAdmin } from '../services/store'

/* shorter names for the menu bar */
const SHORT = { Main: 'Overview', 'Institution management': 'Institution', 'People management': 'People', 'Academic operations': 'Academics', 'Reports and insights': 'Insights' }

/* what each destination needs; Overview and Account are always open */
export default function AdminShell({ portal, base, path, children }) {
  const s = useAdmin()
  const [drop, setDrop] = useState('') // which top menu is open
  const [find, setFind] = useState('')
  const top = useRef(null)
  const [drawer, setDrawer] = useState(false)
  const [loading, setLoading] = useState(true)
  const nav = useRef(null)
  const school = s.profile.type === 'school'
  const label = (n) => (school && n.school) || n.label
  const current = portal.nav.find((n) => n.path === path)
  const open = (n) => !n.module || levelOf(s, s.viewAs, n.module) !== 'none'
  const title = current ? label(current) : 'Page not found'

  useEffect(() => { document.title = `${title}: ${portal.title}, ${s.profile.name}` }, [title, portal, s.profile.name])
  useEffect(() => { const t = setTimeout(() => setLoading(false), 220); return () => clearTimeout(t) }, [])
  /* every visit is a new page load, so bring the highlighted item back into view */
  useEffect(() => { nav.current?.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' }) }, [drawer, path])
  useEffect(() => { if (drawer) { const onKey = (e) => e.key === 'Escape' && setDrawer(false); window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) } }, [drawer])

  useEffect(() => {
    if (!drop && !find) return
    const away = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !top.current?.contains(e.target)) { setDrop(''); setFind('') } }
    window.addEventListener('keydown', away); window.addEventListener('pointerdown', away)
    return () => { window.removeEventListener('keydown', away); window.removeEventListener('pointerdown', away) }
  }, [drop, find])

  const groups = [...new Set(portal.nav.map((n) => n.group))].map((group) => ({ group, items: portal.nav.filter((n) => n.group === group && open(n)) })).filter((g) => g.items.length)
  const bar = groups.filter((g) => g.group !== 'Account')
  const siblings = current && current.group !== 'Main' ? groups.find((g) => g.group === current.group)?.items ?? [] : []
  const hits = find.trim() ? groups.flatMap((g) => g.items).filter((n) => label(n).toLowerCase().includes(find.trim().toLowerCase())).slice(0, 6) : []
  const initials = s.me.name.replace(/^\S+\.\s/, '').split(' ').map((w) => w[0]).join('').slice(0, 2)
  const pop = 'absolute z-30 rounded-2xl border border-night/10 bg-white p-2 text-night shadow-xl shadow-night/15'
  const choice = `flex items-center gap-3 rounded-xl p-2 text-sm font-medium hover:bg-night/5 aria-[current=page]:bg-night/6 aria-[current=page]:font-semibold ${ring}`
  const entry = (n) => (
    <a key={n.path} href={base + n.path} aria-current={n.path === path ? 'page' : undefined} className={choice}>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-night text-rotation-3"><n.icon size={16} strokeWidth={1.8} aria-hidden /></span>
      <span className="leading-tight">{label(n)}</span>
    </a>
  )

  const link = 'group flex w-full items-center gap-3 rounded-xl px-3 py-1.5 text-sm text-ink/65 hover:bg-white/8 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rotation-3'
  const menu = (
    <>
      {[...new Set(portal.nav.map((n) => n.group))].map((group) => {
        const items = portal.nav.filter((n) => n.group === group && open(n))
        if (!items.length) return null
        return (
          <div key={group} data-group={group} className="mb-2">
            <p className="px-3 pt-1 pb-1 text-[11px] font-semibold tracking-wider text-ink/35 uppercase">{group}</p>
            {items.map((n) => (
              <a key={n.path} href={base + n.path} aria-current={n.path === path ? 'page' : undefined} className={`${link} aria-[current=page]:bg-rotation-3/15 aria-[current=page]:font-medium aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_3px_0_0_var(--color-rotation-3)]`}>
                <n.icon size={17} strokeWidth={1.8} aria-hidden className="shrink-0 group-aria-[current=page]:text-rotation-3" />{label(n)}
              </a>
            ))}
            {group === 'Account' && <a href="/login" className={link}><LogOut size={17} strokeWidth={1.8} aria-hidden />Sign out</a>}
          </div>
        )
      })}
    </>
  )
  const side = (
    <>
      <div className="flex items-center gap-3 px-4 py-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-rotation-3 font-display text-sm font-bold text-night">{tenant.initials}</span>
        <div className="min-w-0"><p className="truncate font-display text-sm font-semibold">{s.profile.name}</p><p className="flex items-center gap-1 text-xs text-rotation-3"><ShieldCheck size={12} aria-hidden />Admin portal</p></div>
      </div>
      <nav ref={nav} aria-label="Admin menu" className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">{menu}</nav>
      <div className="border-t border-white/8 px-5 py-3"><Logo className="text-ink/45 [&>img]:size-6 [&>span]:text-xs" /></div>
    </>
  )
  const round = 'relative grid size-10 shrink-0 place-items-center rounded-lg text-ink/75 hover:bg-white/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-rotation-3'
  const denied = current && !open(current)

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        <div className="relative isolate min-h-svh bg-ink text-night print:bg-white">
          {drawer && (
            <div className="fixed inset-0 z-30 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
              <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="absolute inset-0 bg-night/45" />
              <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-night text-ink">
                <button type="button" autoFocus onClick={() => setDrawer(false)} aria-label="Close" className="absolute top-3 right-2 grid size-9 place-items-center rounded-full hover:bg-white/10"><X size={18} aria-hidden /></button>
                {side}
              </div>
            </div>
          )}
          <header ref={top} className="sticky top-0 z-20 print:hidden">
            <div className="bg-night text-ink">
              <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 lg:px-8">
                <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" className={`${round} lg:hidden`}><Menu size={18} aria-hidden /></button>
                <a href={base} className="flex min-w-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-rotation-3">
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-rotation-3 font-display text-sm font-bold text-night">{tenant.initials}</span>
                  <span className="min-w-0 max-sm:hidden"><span className="block truncate font-display text-sm font-bold">{s.profile.name}</span><span className="flex items-center gap-1 text-xs text-rotation-3"><ShieldCheck size={12} aria-hidden />Admin portal</span></span>
                </a>
                <form role="search" className="relative mx-auto w-full max-w-sm max-md:hidden" onSubmit={(e) => { e.preventDefault(); if (hits[0]) window.location.assign(base + hits[0].path) }}>
                  <Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink/50" />
                  <input type="search" value={find} onChange={(e) => { setFind(e.target.value); setDrop('') }} aria-label="Find a page" placeholder="Find a page" className="h-10 w-full rounded-lg border border-white/10 bg-white/8 pr-3 pl-9 text-sm text-ink placeholder:text-ink/45 focus-visible:outline-2 focus-visible:outline-rotation-3" />
                  {find.trim() && <div className={`${pop} top-12 right-0 left-0`}>{hits.length ? hits.map(entry) : <p className="p-3 text-sm text-night/55">No page matches.</p>}</div>}
                </form>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <label className="flex items-center gap-2 text-xs text-ink/55"><span className="max-xl:sr-only">Preview as</span>
                    <select value={s.viewAs} onChange={(e) => update((d) => { d.viewAs = e.target.value })} className="h-10 max-w-44 rounded-lg border border-white/10 bg-night px-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-rotation-3">
                      {['admin', 'coordinator', 'head'].map((r) => <option key={r} value={r}>{ROLES[r][0]}</option>)}
                    </select>
                  </label>
                  <a href={`${base}/notifications`} aria-label="Notifications" className={`${round} max-sm:hidden`}><Bell size={18} aria-hidden /></a>
                  <div className="relative">
                    <button type="button" onClick={() => { setDrop(drop === 'Account' ? '' : 'Account'); setFind('') }} aria-expanded={drop === 'Account'} aria-label="Account menu" className="grid size-10 place-items-center rounded-full bg-rotation-3 font-display text-sm font-bold text-night focus-visible:outline-2 focus-visible:outline-ink">{initials}</button>
                    {drop === 'Account' && (
                      <div className={`${pop} top-12 right-0 w-60`}>
                        <p className="border-b border-night/8 px-2 pt-1 pb-2 text-sm font-bold">{s.me.name}</p>
                        {groups.find((g) => g.group === 'Account')?.items.map(entry)}
                        <a href="/login" className={choice}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-night/6"><LogOut size={16} aria-hidden /></span>Sign out</a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <nav aria-label="Admin menu" className="border-b border-night/10 bg-white max-lg:hidden">
              <ul className="mx-auto flex h-13 w-full max-w-7xl items-center gap-1 px-8">
                {bar.map((g, i) => {
                  const on = current?.group === g.group
                  const look = `flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${on ? 'bg-night text-ink' : 'text-night/65 hover:bg-night/6 hover:text-night'} ${ring}`
                  if (g.group === 'Main') return <li key={g.group}><a href={base} aria-current={on ? 'page' : undefined} className={look}>{SHORT.Main}</a></li>
                  return (
                    <li key={g.group} className="relative">
                      <button type="button" aria-expanded={drop === g.group} onClick={() => { setDrop(drop === g.group ? '' : g.group); setFind('') }} className={look}>
                        {SHORT[g.group] ?? g.group}<ChevronDown size={14} aria-hidden className={`transition-transform ${drop === g.group ? 'rotate-180' : ''}`} />
                      </button>
                      {drop === g.group && (
                        <div className={`${pop} top-12 ${i >= bar.length - 2 ? 'right-0' : 'left-0'} ${g.items.length > 3 ? 'grid w-[32rem] grid-cols-2 gap-1' : 'w-72'}`}>
                          <p className={`px-2 pt-1 pb-1 text-[10px] font-bold tracking-wider text-night/40 uppercase ${g.items.length > 3 ? 'col-span-2' : ''}`}>{g.group}</p>
                          {g.items.map(entry)}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </nav>
          </header>
          <main className="mx-auto w-full max-w-7xl px-4 pt-5 pb-16 lg:px-8 lg:pt-6">
            <div className="mb-4 print:hidden">
              <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
              <p className="text-xs text-night/50">{s.profile.name}, {tenant.academicYear}</p>
              {siblings.length > 1 && (
                <ul aria-label={`Pages in ${current.group}`} className="mt-3 flex flex-wrap gap-1.5">
                  {siblings.map((n) => (
                    <li key={n.path} className="shrink-0">
                      <a href={base + n.path} aria-current={n.path === path ? 'page' : undefined} className={`flex h-9 items-center gap-2 rounded-lg border border-night/10 bg-white px-3 text-xs font-semibold text-night/65 hover:border-night/35 hover:text-night aria-[current=page]:border-night aria-[current=page]:text-night aria-[current=page]:shadow-sm ${ring}`}>
                        <n.icon size={14} aria-hidden />{label(n)}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {s.viewAs !== 'admin' && <p role="status" className="mb-4 rounded-2xl bg-warning/25 px-4 py-2.5 text-sm">Previewing as {ROLES[s.viewAs][0]}. Menu items and actions follow that role’s permissions.</p>}
            {loading
              ? <div role="status" aria-label="Loading" className="animate-pulse space-y-3"><div className="h-22 rounded-3xl bg-night/8" /><div className="h-40 rounded-3xl bg-night/5" /></div>
              : denied ? <p className="rounded-3xl border border-dashed border-night/15 bg-white p-8 text-center text-sm text-night/60">{ROLES[s.viewAs][0]} does not have access to this page.</p>
                : <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">{children}</m.div>}
          </main>
          <FeedbackHost />
        </div>
      </MotionConfig>
    </LazyMotion>
  )
}
