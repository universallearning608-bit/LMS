import { classTitle } from '../../../teacher/lib/classes'
import { niceDate, niceWhen, nowLocal } from '../../../teacher/lib/grades'
import { cleanDoc } from '../../../../curriculum/model'
import { cloCode } from '../../../../curriculum/obe'
import { classLink, educatorOf, noticesOf } from '../../services/learning'
import { Card, Heading, Progress, ring } from '../ui'

const link = `font-medium underline underline-offset-4 ${ring}`
const note = 'text-sm text-night/55'

export default function Overview({ entry, deadlines }) {
  const { cls, doc, progress } = entry
  const educator = educatorOf(cls)
  const d = doc && cleanDoc(doc)
  const notices = noticesOf(cls).slice(0, 4)
  const upcoming = cls.status === 'archived' ? [] : cls.sessions.filter((s) => s.status !== 'cancelled' && `${s.date}T${s.end || s.start}` >= nowLocal()).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 4)

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <Card>
        <Heading>About this class</Heading>
        <p className="text-sm">{cls.description || 'Your educator has not added a description.'}</p>
        <dl className="mt-3 space-y-1.5 text-sm">
          {[['Class', classTitle(cls)], ['Subject', `${cls.subject} (${cls.code})`], ['Term', `${cls.academicYear}, semester ${cls.semester}`], ['Section', cls.section]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-night/55">{k}</dt><dd className="text-right">{v}</dd></div>)}
        </dl>
      </Card>
      <Card>
        <Heading>Educator</Heading>
        <p className="text-sm font-semibold">{educator.name}</p>
        <p className={note}>{[educator.designation, educator.department].filter(Boolean).join(', ')}</p>
        {educator.email && <p className={note}><a className={link} href={`mailto:${educator.email}`}>{educator.email}</a></p>}
        <p className="mt-2 text-sm"><a className={link} href="/student/messages">Send a message</a></p>
        <div className="mt-4 border-t border-night/8 pt-3">
          <p className="mb-1 text-sm font-semibold">Your progress: {progress.done} of {progress.total} lessons, {progress.percent}%</p>
          <Progress value={progress.percent} label="Overall learning progress" />
        </div>
      </Card>
      <Card className="lg:col-span-2">
        <Heading>Course objectives and outcomes</Heading>
        {!d && <p className={note}>The curriculum is not published yet.</p>}
        {d && !d.objectives.length && !d.clos.length && <p className={note}>These are in the <a className={link} href={classLink(cls, 'curriculum')}>curriculum document</a>.</p>}
        {d?.objectives.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{d.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>}
        {d?.clos.length > 0 && <ul className="mt-3 space-y-1.5 text-sm">{d.clos.map((c, i) => <li key={c.id} className="flex gap-3"><span className="w-11 shrink-0 font-semibold">{cloCode(i)}</span><span>{c.text}</span></li>)}</ul>}
      </Card>
      <Card>
        <Heading>Upcoming classes and deadlines</Heading>
        <ul className="divide-y divide-night/8 text-sm">
          {deadlines.map((x) => <li key={x.key} className="py-2"><a className={link} href={x.href}>{x.title}</a><span className="block text-night/55">{x.kind}, due {niceWhen(x.at)}</span></li>)}
          {upcoming.map((s) => <li key={s.id} className="py-2"><span className="font-medium">{s.title || s.type}</span><span className="block text-night/55">{niceDate(s.date)}, {s.start} to {s.end}, {s.room || s.delivery}</span></li>)}
        </ul>
        {!deadlines.length && !upcoming.length && <p className={note}>Nothing coming up.</p>}
      </Card>
      <Card>
        <Heading>Announcements</Heading>
        <ul className="divide-y divide-night/8 text-sm">{notices.map((p) => <li key={p.id} className="py-2">{cls.status === 'archived' ? <span className="font-medium">{p.title}</span> : <a className={link} href={`/student/announcements?item=${p.id}`}>{p.title}</a>}<span className="block text-night/55">{niceDate(p.at.slice(0, 10))}</span></li>)}</ul>
        {!notices.length && <p className={note}>No announcements for this class.</p>}
      </Card>
    </div>
  )
}
