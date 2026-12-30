/* Dashboard strip: unread urgent and important notices stand out, then the newest. */
import { useMyAnnouncements } from './myAnnouncements'
import { ring } from './ui'

const tone = { Urgent: 'bg-rotation-2/20 hover:bg-rotation-2/30', Important: 'bg-rotation-1/20 hover:bg-rotation-1/30', Normal: 'bg-night/4 hover:bg-night/8' }
const weight = (r) => (r.read ? 0 : 1) * 10 + ({ Urgent: 2, Important: 1 }[r.p.priority] ?? 0)

export default function NoticeBoard() {
  const { list, unread } = useMyAnnouncements()
  if (!list.length) return null
  const top = [...list].sort((a, b) => weight(b) - weight(a)).slice(0, 3)
  return (
    <section aria-label="Announcements" className="rounded-3xl border border-night/8 bg-white p-4">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-display font-bold tracking-tight">Announcements{unread.length > 0 && <span className="ml-2 text-xs font-medium text-night/55">{unread.length} unread</span>}</h2>
        <a href="/student/announcements" className={`text-xs font-medium underline underline-offset-2 ${ring}`}>See all</a>
      </div>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-3">
        {top.map(({ c, p, read }) => (
          <li key={p.id}>
            <a href={`/student/announcements?item=${p.id}`} className={`block h-full rounded-2xl px-4 py-3 ${tone[p.priority]} ${ring}`}>
              <span className="block text-[11px] font-semibold text-night/55">{p.priority !== 'Normal' && `${p.priority}, `}{c.subject}{!read && ', new'}</span>
              <span className="block truncate text-sm font-semibold">{p.title}</span>
              <span className="block truncate text-xs text-night/55">{p.body}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
