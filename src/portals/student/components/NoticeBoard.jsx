/* Dashboard list: unread urgent and important notices first, then the newest. */
import { Megaphone } from 'lucide-react'
import { useMyAnnouncements } from './myAnnouncements'
import { ring } from './ui'

const tone = { Urgent: 'bg-rotation-2', Important: 'bg-rotation-1', Normal: 'bg-night/20' }
const feature = { Urgent: 'bg-rotation-2/20', Important: 'bg-rotation-1/20', Normal: 'bg-night/4' }
const weight = (r) => (r.read ? 0 : 1) * 10 + ({ Urgent: 2, Important: 1 }[r.p.priority] ?? 0)

export default function NoticeBoard() {
  const { list, unread } = useMyAnnouncements()
  if (!list.length) return null
  const top = [...list].sort((a, b) => weight(b) - weight(a)).slice(0, 4)
  const [first, ...rest] = top
  return (
    <section aria-label="Announcements" className="rounded-3xl border border-night/6 bg-white p-5 shadow-[0_1px_2px_rgb(21_22_26/0.04),0_12px_32px_-16px_rgb(21_22_26/0.12)]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-base font-bold tracking-tight">Announcements{unread.length > 0 && <span className="ml-2 text-xs font-medium text-night/45">{unread.length} unread</span>}</h2>
        <a href="/student/announcements" className={`text-xs text-night/55 hover:text-night ${ring}`}>See all</a>
      </div>
      <a href={`/student/announcements?item=${first.p.id}`} className={`mt-3 block rounded-xl p-4 transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none ${feature[first.p.priority] ?? feature.Normal} ${ring}`}>
        <span className="flex items-center gap-2 text-[11px] font-semibold text-night/60"><Megaphone size={13} aria-hidden />{first.p.priority !== 'Normal' && `${first.p.priority}, `}{first.c.subject}</span>
        <span className="mt-1.5 block font-display text-base leading-5 font-bold">{first.p.title}</span>
        <span className="mt-1 line-clamp-2 text-xs leading-4.5 text-night/65">{first.p.body}</span>
      </a>
      <ul className="mt-1 divide-y divide-night/8">
        {rest.map(({ c, p, read }) => (
          <li key={p.id}>
            <a href={`/student/announcements?item=${p.id}`} className={`group flex gap-3 py-3 ${ring}`}>
              <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${tone[p.priority] ?? tone.Normal}`} />
              <span className="min-w-0">
                <span className={`line-clamp-2 text-sm leading-5 group-hover:underline ${read ? 'font-medium' : 'font-semibold'}`}>{p.title}</span>
                <span className="mt-0.5 block truncate text-xs text-night/50">{p.priority !== 'Normal' && `${p.priority}, `}{c.subject}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
