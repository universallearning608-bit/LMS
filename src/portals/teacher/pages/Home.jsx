import { published } from '../../../announcements/model'
import { Plus } from 'lucide-react'
import Banner from '../../../components/portal/Banner'
import { Card, Heading, ring, tones } from '../../../components/portal/ui'
import { Chip, Stats, link, note } from '../components/kit'
import { Bars } from '../components/lazyCharts'
import { active, assignmentStatus, attendance, average, examStatus, niceDate, niceWhen, riskReasons, today, toMark } from '../lib/grades'
import { useData } from '../services/teacherApi'
import { sessionName } from '../components/sessionForm'
import { classTitle, group } from '../lib/classes'
import { faculty } from '../services/tenant'
import { unanswered } from '../components/forum'

const url = (c, tab, item) => `/teacher/class?id=${c.id}&tab=${tab}${item ? `&item=${item}` : ''}`

function Section({ title, more, empty, items }) {
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3"><Heading>{title}</Heading>{more && <a className={link} href={more}>View all</a>}</div>
      <ul className="divide-y divide-night/8">
        {items.map(({ key, href, name, sub, tag, tone }) => (
          <li key={key}><a href={href} className={`flex items-center justify-between gap-3 py-2.5 ${ring}`}>
            <span className="min-w-0"><span className="block truncate text-sm font-semibold">{name}</span><span className={`block truncate ${note}`}>{sub}</span></span>
            {tag && <Chip tone={tone}>{tag}</Chip>}
          </a></li>
        ))}
      </ul>
      {!items.length && <p className={note}>{empty}</p>}
    </Card>
  )
}

export default function Home() {
  const data = useData()
  const classes = data.classes.filter((c) => c.status !== 'archived')
  const each = (fn) => classes.flatMap((c) => fn(c).map((x) => ({ ...x, cls: c })))
  const people = new Set(classes.flatMap((c) => active(c).map((s) => s.id))).size
  const marking = each(toMark)
  const sessions = each((c) => c.sessions.filter((s) => s.date >= today() && s.status !== 'cancelled')).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const exams = each((c) => c.exams.filter((e) => ['Scheduled', 'Ongoing'].includes(examStatus(e)))).sort((a, b) => a.start.localeCompare(b.start))
  const work = each((c) => c.assignments.filter((a) => a.published))
  const deadlines = work.filter((a) => a.due.slice(0, 10) >= today()).sort((a, b) => a.due.localeCompare(b.due))
  const submissions = work.flatMap((a) => Object.entries(a.work).map(([sid, w]) => ({ a, sid, w, s: a.cls.students.find((x) => x.id === sid) }))).filter((x) => x.s).sort((x, y) => y.w.at.localeCompare(x.w.at))
  const posts = each((c) => published(c)).sort((a, b) => b.at.localeCompare(a.at))
  const queries = each((c) => c.posts.filter((p) => p.type === 'discussion' && unanswered(p)))
  const activity = each((c) => c.log).sort((a, b) => b.at.localeCompare(a.at))
  const risk = each((c) => active(c).map((s) => ({ s, why: riskReasons(c, s.id) })).filter((r) => r.why.length))
  const byClass = classes.map((c) => ({ name: `${c.code} ${group(c)}`, value: average(active(c).map((s) => attendance(c, s.id).percent)) })).filter((x) => x.value != null)
  const overall = average(classes.flatMap((c) => active(c).map((s) => attendance(c, s.id).percent)))
  const next = sessions[0]

  return (
    <div className="space-y-5">
      <Banner label="Next teaching session" eyebrow={`Welcome, ${faculty.name}`} title={next ? `${next.cls.subject}: ${sessionName(next)}` : 'No sessions planned'}
        detail={next ? `${group(next.cls)}, ${niceWhen(`${next.date}T${next.start}`)}, ${next.room || next.delivery}` : 'Schedule one from the timetable.'}
        action={<a href="/teacher/classes?new=1" className={`inline-flex items-center gap-1.5 rounded-full bg-mint px-4 py-2.5 text-sm font-semibold text-night ${ring}`}><Plus size={16} aria-hidden /> Create class</a>}
        figures={[['To be marked', marking.reduce((n, m) => n + m.count, 0)], ['Open queries', queries.length]]} />
      <Stats items={[['Total classes', classes.length], ['Students', people], ['Awaiting evaluation', marking.reduce((n, m) => n + m.count, 0)], ['Upcoming quizzes and exams', exams.length], ['Average attendance', overall == null ? '-' : `${overall}%`], ['Pending student queries', queries.length], ['Need support', risk.length], ['Upcoming deadlines', deadlines.length]]} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section title="Upcoming teaching sessions" more="/teacher/timetable" empty="No sessions planned." items={sessions.slice(0, 5).map((s) => ({ key: s.cls.id + s.id, href: `/teacher/timetable?class=${s.cls.id}`, name: `${s.cls.subject}: ${sessionName(s)}`, sub: `${group(s.cls)}, ${s.room || s.delivery}`, tag: `${niceDate(s.date).slice(0, -5)}, ${s.start}` }))} />
        <Section title="Recent submissions" more="/teacher/assignments" empty="Nothing handed in yet." items={submissions.slice(0, 5).map(({ a, sid, w, s }) => ({ key: a.cls.id + a.id + sid, href: url(a.cls, 'assignments', a.id), name: s.name, sub: `${a.title}, ${niceWhen(w.at)}`, tag: w.returned ? 'Returned' : w.marks == null ? 'To mark' : 'Marked', tone: w.marks == null ? 'warn' : 'good' }))} />
        <Section title="Quizzes and exams scheduled" more="/teacher/assessments" empty="Nothing scheduled." items={exams.slice(0, 5).map((e) => ({ key: e.cls.id + e.id, href: url(e.cls, 'assessments', e.id), name: e.title, sub: `${e.cls.subject}, ${niceWhen(e.start)}`, tag: examStatus(e), tone: examStatus(e) === 'Scheduled' ? 'warn' : 'good' }))} />
        <Section title="Students needing support" more="/teacher/reports" empty="No one is flagged." items={risk.slice(0, 5).map(({ s, cls, why }) => ({ key: cls.id + s.id, href: url(cls, 'performance'), name: s.name, sub: cls.subject, tag: why[0], tone: 'bad' }))} />
        <Section title="Recent announcements" more="/teacher/announcements" empty="No announcements yet." items={posts.slice(0, 4).map((p) => ({ key: p.cls.id + p.id, href: url(p.cls, 'announcements'), name: p.title, sub: `${p.cls.subject}, ${niceWhen(p.at)}` }))} />
        <Section title="Upcoming deadlines" more="/teacher/calendar" empty="No deadlines ahead." items={deadlines.slice(0, 4).map((a) => ({ key: a.cls.id + a.id, href: url(a.cls, 'assignments', a.id), name: a.title, sub: `${a.cls.subject}, ${niceWhen(a.due)}`, tag: assignmentStatus(a.cls, a), tone: 'good' }))} />
        <Section title="Pending student queries" more="/teacher/forum" empty="Every question is answered." items={queries.slice(0, 4).map((p) => ({ key: p.cls.id + p.id, href: url(p.cls, 'forum'), name: p.title, sub: `${p.by}, ${p.cls.subject}` }))} />
        <Section title="Recent activity" empty="What you change appears here." items={activity.slice(0, 5).map((l, i) => ({ key: i, href: url(l.cls, 'overview'), name: l.text, sub: `${l.cls.subject}, ${niceWhen(l.at)}` }))} />
      </div>
      <Card>
        <Heading>Attendance by class</Heading>
        {byClass.length ? <Bars data={byClass} /> : <p className={note}>No attendance taken yet.</p>}
      </Card>
      {classes.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => <li key={c.id}><a href={url(c, 'overview')} className={`block rounded-3xl p-4 ${tones[c.tone]} ${ring}`}><span className="block font-display font-semibold">{classTitle(c)}</span><span className="text-sm text-night/65">{c.code}, {active(c).length} students</span></a></li>)}
        </ul>
      )}
      <p className={note}>Sample data, saved only in this browser.</p>
    </div>
  )
}
