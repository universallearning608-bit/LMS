import { LogOut } from 'lucide-react'
import { useEffect } from 'react'
import Logo from '../../landing/Logo'

/* The frame all three portals share: menu on the left (a scrolling row on phones), page on the right. */
export default function DashboardLayout({ portal, base, path, college, children }) {
  const current = portal.nav.find((item) => item.path === path)

  useEffect(() => {
    document.title = `${current?.label ?? 'Not found'}: ${portal.title}, ${college.name}`
  }, [current, portal, college])

  return (
    <div className="min-h-svh bg-bg text-ink lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-white/10 bg-night max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:border-r">
        <div className="px-5 py-4">
          <p className="font-display text-lg leading-tight">{college.name}</p>
          <p className="text-xs text-ink/55">{portal.title} portal</p>
        </div>
        <nav aria-label={`${portal.title} menu`} className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col">
          {portal.nav.map(({ path: to, label, icon: Icon }) => (
            <a
              key={to}
              href={base + to}
              aria-current={to === path ? 'page' : undefined}
              className="flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm text-ink/65 hover:bg-white/6 hover:text-ink aria-[current=page]:bg-mint/12 aria-[current=page]:font-medium aria-[current=page]:text-mint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mint"
            >
              <Icon size={17} aria-hidden />
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-auto space-y-4 p-5 max-lg:hidden">
          <a href="/login" className="flex items-center gap-3 text-sm text-ink/65 hover:text-ink">
            <LogOut size={17} aria-hidden /> Sign out
          </a>
          <Logo className="text-ink/45 [&>span]:text-xs [&>svg]:size-4" />
        </div>
      </aside>

      <main className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-8 lg:py-8">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="font-display text-2xl lg:text-3xl">{current?.label ?? 'Page not found'}</h1>
          <a href="/login" className="text-sm text-ink/60 lg:hidden">Sign out</a>
        </div>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  )
}
