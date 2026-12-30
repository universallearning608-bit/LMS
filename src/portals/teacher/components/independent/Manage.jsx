/* Running a course: learners, marking, questions, announcements and earlier versions. */
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs } from '../../../../components/portal/ui'
import { isComplete, lessonsOf, progressOf, totalMarks, uid } from '../../../../courses/model'
import { update, updateCourse, useCourses } from '../../../../courses/store'
import { autoMarked, correct } from '../../../../content/model'
import { confirm, toast } from '../../services/notify'
import { Chip, Empty, MarkInput, Stats, Table, field, link, note } from '../kit'
import { Area, Label } from '../content/parts'

const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export default function Manage({ course, go }) {
  const { enrolments, threads } = useCourses()
  const [tab, setTab] = useState('students')
  const content = course.live ?? course.content
  const people = enrolments.filter((e) => e.courseId === course.id)
  const active = people.filter((e) => e.status === 'active')
  const pending = content.assessments.flatMap((a) => active.flatMap((e) => (e.attempts[a.id] ?? []).filter((t) => t.status === 'pending').map((t) => ({ a, e, t }))))
  const asked = threads.filter((t) => t.courseId === course.id)
  const open = asked.filter((t) => !t.resolved)
  const percents = active.map((e) => progressOf(content, e).percent)
  const opened = active.map((e) => lessonsOf(content).filter((x) => e.progress[x.l.id]?.opened).length)
  const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0)
  const decide = (id, status) => update((s) => { const e = s.enrolments.find((x) => x.id === id); e.status = status; e.at = new Date().toISOString() })

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => go()} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> All courses</button>
      <h2 className="font-display text-xl font-semibold tracking-tight">{content.title || 'Untitled course'}</h2>
      <Stats items={[['Enrolled', active.length], ['Completed', active.filter((e) => isComplete(content, e)).length], ['Average progress', `${average(percents)}%`], ['Lessons opened per learner', average(opened)]]} />
      <Tabs label="Manage course" value={tab} onChange={setTab} options={[['students', 'Learners'], ['marking', `Marking (${pending.length})`], ['questions', `Questions (${open.length})`], ['news', 'Announcements'], ['versions', 'Versions']]} />

      {tab === 'students' && <Table head={['Learner', 'Institution', 'Joined', 'Progress', 'Status']} empty="No one has enrolled yet." rows={people.map((e) => {
        const p = progressOf(content, e).percent
        return {
          key: e.id, sort: [e.name, e.institution, e.at, p, e.status],
          cells: [e.name, e.institution, day(e.at), e.status === 'active' ? `${p}%` : '–',
            e.status === 'pending'
              ? <span className="flex gap-2"><Button onClick={() => { decide(e.id, 'active'); toast('Approved') }}>Approve</Button><Button variant="light" onClick={() => decide(e.id, 'rejected')}>Reject</Button></span>
              : <Chip tone={e.status === 'active' ? (isComplete(content, e) ? 'good' : 'plain') : 'bad'}>{e.status === 'active' ? (isComplete(content, e) ? 'Completed' : 'Learning') : 'Not approved'}</Chip>],
        }
      })} />}

      {tab === 'marking' && (pending.length ? pending.map(({ a, e, t }) => <Marking key={e.id + t.id} a={a} enrolment={e} attempt={t} />) : <Empty>Nothing is waiting to be marked.</Empty>)}

      {tab === 'questions' && (asked.length ? asked.map((t) => <Thread key={t.id} t={t} by={content.instructor.name} lesson={lessonsOf(content).find((x) => x.l.id === t.lessonId)?.l.title ?? content.assessments.find((a) => a.id === t.lessonId)?.title} />) : <Empty>No questions yet.</Empty>)}

      {tab === 'news' && <News course={course} />}

      {tab === 'versions' && (course.versions.length ? (
        <Card><ul className="divide-y divide-night/8">
          {[...course.versions].reverse().map((v) => (
            <li key={v.n} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="flex-1"><span className="font-semibold">Version {v.n}</span> <span className="text-night/55">published {day(v.at)}, {lessonsOf(v.content).length} lessons</span></span>
              {v.n === course.version && course.listed && <Chip tone="good">In the gallery</Chip>}
              <Button variant="light" onClick={async () => { if (await confirm(`Restore version ${v.n}?`, 'It replaces your current draft. Learners see no change until you publish.', 'Restore')) { updateCourse(course.id, (c) => { c.content = structuredClone(v.content) }); toast('Restored into your draft') } }}>Restore to draft</Button>
            </li>
          ))}
        </ul></Card>
      ) : <Empty>A version is kept each time the course is published.</Empty>)}
    </div>
  )
}

function Marking({ a, enrolment, attempt }) {
  const written = a.type === 'quiz' ? a.questions.filter((q) => !autoMarked(q)) : []
  const auto = a.type === 'quiz' ? a.questions.reduce((n, q) => n + (autoMarked(q) && correct(q, attempt.answers[q.id]) ? Number(q.marks) : 0), 0) : 0
  const [marks, setMarks] = useState({})
  const [feedback, setFeedback] = useState('')
  const keys = a.type === 'quiz' ? written.map((q) => [q.id, q.marks, q.text]) : [['total', totalMarks(a), 'Mark for this submission']]
  const ready = keys.every(([k]) => marks[k] != null)
  const save = () => {
    update((s) => {
      const t = s.enrolments.find((e) => e.id === enrolment.id).attempts[a.id].find((x) => x.id === attempt.id)
      Object.assign(t, { marks, feedback: feedback.trim(), status: 'graded', score: a.type === 'quiz' ? auto + written.reduce((n, q) => n + marks[q.id], 0) : marks.total })
    })
    toast('Marked. The learner can see the result.')
  }
  return (
    <Card className="space-y-3">
      <p className="text-sm font-semibold">{enrolment.name} <span className="font-normal text-night/55">{enrolment.institution}, {a.title}</span></p>
      {a.type === 'project' && <p className="rounded-2xl bg-night/4 p-3 text-sm whitespace-pre-wrap">{attempt.text}</p>}
      {keys.map(([k, max, text]) => (
        <div key={k} className="space-y-1.5">
          <p className="text-sm font-medium">{text}</p>
          {a.type === 'quiz' && <p className="rounded-2xl bg-night/4 p-3 text-sm whitespace-pre-wrap">{attempt.answers[k]}</p>}
          <p className="flex items-center gap-2 text-sm"><MarkInput live value={marks[k]} max={max} label={`Mark out of ${max}`} onSave={(v) => setMarks((m) => ({ ...m, [k]: v ?? undefined }))} /> out of {max}</p>
        </div>
      ))}
      <Label text="Feedback"><Area rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Label>
      <Button disabled={!ready} onClick={save}>Release result</Button>
    </Card>
  )
}

function Thread({ t, lesson, by }) {
  const [text, setText] = useState('')
  const edit = (fn) => update((s) => fn(s.threads.find((x) => x.id === t.id)))
  return (
    <Card className="space-y-2">
      <p className="text-xs text-night/50">{lesson ?? 'Removed lesson'}, {day(t.at)}</p>
      <p className="text-sm"><span className="font-semibold">{t.name}: </span>{t.text}</p>
      {t.replies.map((r) => <p key={r.id} className="rounded-2xl bg-night/5 px-3 py-2 text-sm"><span className="font-semibold">{r.name}: </span>{r.text}</p>)}
      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; edit((x) => { x.replies.push({ id: uid(), name: by, text: text.trim(), at: new Date().toISOString(), staff: true }); x.resolved = true }); setText('') }} className="flex gap-2">
        <input aria-label={`Reply to ${t.name}`} placeholder="Reply" value={text} onChange={(e) => setText(e.target.value)} className={`${field} !mt-0 min-w-0`} />
        <Button type="submit" disabled={!text.trim()}>Send</Button>
      </form>
      <button type="button" className={link} onClick={() => edit((x) => { x.resolved = !x.resolved })}>{t.resolved ? 'Reopen' : 'Mark as resolved'}</button>
    </Card>
  )
}

function News({ course }) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const post = () => {
    updateCourse(course.id, (c) => { c.announcements.unshift({ id: uid(), title: title.trim(), text: text.trim(), at: new Date().toISOString() }) })
    setTitle(''); setText(''); toast('Announcement posted')
  }
  return (
    <>
      <Card className="space-y-3">
        <Label text="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></Label>
        <Label text="Message"><Area rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Label>
        <Button disabled={!title.trim() || !text.trim()} onClick={post}>Post to learners</Button>
        {!course.content.settings.announcements && <p className={note}>Announcements are switched off in course settings.</p>}
      </Card>
      {course.announcements.map((n) => <Card key={n.id}><p className="text-sm font-semibold">{n.title}</p><p className="text-sm whitespace-pre-wrap text-night/70">{n.text}</p><p className="mt-1 text-xs text-night/45">{day(n.at)}</p></Card>)}
    </>
  )
}
