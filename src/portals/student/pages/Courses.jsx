/* Academic classes: the student's cards, and the learning space of the one they open.
   Independent courses are in the Gallery. */
import { ArrowLeft, Play, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { classTitle } from '../../teacher/lib/classes'
import { niceWhen, nowLocal } from '../../teacher/lib/grades'
import JoinClass from '../components/JoinClass'
import Materials from '../components/class/Materials'
import Overview from '../components/class/Overview'
import ProgressTab from '../components/class/ProgressTab'
import Syllabus from '../components/class/Syllabus'
import Work from '../components/class/Work'
import { standing } from '../components/Assessments'
import { Button, Progress, Tabs, ring, tones } from '../components/ui'
import { student } from '../data'
import { classLink, educatorOf, markSeen, useMyClasses } from '../services/learning'

const tabs = [['overview', 'Overview'], ['curriculum', 'Curriculum and syllabus'], ['materials', 'Learning materials'], ['progress', 'Progress'], ['work', 'Quizzes and lectures']]
const empty = 'rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55'
const read = () => {
  const q = new URLSearchParams(window.location.search)
  /* old Syllabus links land on the curriculum of that class */
  const old = window.location.pathname.endsWith('/curriculum')
  const tab = old ? 'curriculum' : q.get('tab') ?? (q.get('item') ? 'materials' : 'overview')
  return { id: q.get('class') ?? '', tab: tabs.some(([k]) => k === tab) ? tab : 'overview', item: q.get('item') ?? '' }
}

const Count = ({ n }) => n > 0 && <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-rotation-2 px-1.5 align-middle text-[11px] font-bold text-night tabular-nums">{n}<span className="sr-only"> new</span></span>
const many = (n, word) => n > 0 && `${n} ${word}${n === 1 ? '' : 's'}`
/* which list of new things each section shows */
const freshKey = { materials: 'materials', work: 'work', curriculum: 'curriculum' }

/* open quizzes and exams of one class, soonest first */
function deadlinesFor(entry) {
  const { cls, sid } = entry
  if (cls.status !== 'published') return []
  return [
    ...cls.exams.filter((e) => e.published && !(e.publishAt > nowLocal()) && standing(e, e.work[sid], sid).group < 2).map((e) => ({ key: e.id, title: e.title, kind: 'Quiz or exam', at: e.end || e.start, href: `/student/exams?item=${e.id}` })),
  ].sort((a, b) => a.at.localeCompare(b.at))
}

export default function Courses() {
  const classes = useMyClasses()
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const back = () => setRoute(read())
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  const go = (id, tab = 'overview', item = '') => {
    if (id !== route.id) setMarked([])
    window.history.pushState(null, '', id ? classLink({ id }, tab, item) : '/student/courses')
    setRoute({ id, tab, item })
    window.scrollTo(0, 0)
  }
  const entry = classes.find((c) => c.cls.id === route.id)

  /* opening a section clears its badge; what was new stays marked until the student leaves the class */
  const [marked, setMarked] = useState([])
  const key = route.item ? undefined : freshKey[route.tab]
  const unseen = (key && entry?.fresh[key].join()) || ''
  useEffect(() => {
    if (!unseen) return
    const ids = unseen.split(',')
    setMarked((m) => [...m, ...ids])
    markSeen(entry.cls, entry.sid, ids)
  }, [unseen]) // eslint-disable-line react-hooks/exhaustive-deps

  if (route.id && !entry) return <p className={empty}>You do not have access to this class. <a href="/student/courses" className="underline">See your classes</a>.</p>
  if (!entry) return <Dashboard classes={classes} go={go} />

  const { cls, progress, resume } = entry
  const deadlines = deadlinesFor(entry)
  const open = (tab, item) => go(cls.id, tab, item)

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => go('')} className={`inline-flex items-center gap-1.5 text-sm text-night/55 hover:text-night ${ring}`}><ArrowLeft size={15} aria-hidden /> All classes</button>
      <section aria-label="Class" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-night px-5 py-4 text-ink">
        <div className="min-w-0">
          <p className="text-xs font-medium text-mint">{cls.code}, {cls.academicYear}, semester {cls.semester}, section {cls.section}{cls.status === 'archived' && ', archived'}</p>
          <h2 className="font-display text-xl font-semibold tracking-tight">{classTitle(cls)}</h2>
          <p className="text-xs text-ink/65">{educatorOf(cls).name}. {progress.done} of {progress.total} lessons completed</p>
        </div>
        {resume.item && cls.status !== 'archived' && <Button variant="mint" onClick={() => open('materials', resume.item.id)}><Play size={14} fill="currentColor" aria-hidden /> Resume learning</Button>}
      </section>
      <Tabs label="Class sections" value={route.tab} onChange={(t) => open(t)} options={tabs.map(([k, t]) => [k, <>{t}<Count n={entry.fresh[freshKey[k]]?.length} /></>])} />
      {route.tab === 'overview' && <Overview entry={entry} deadlines={deadlines} />}
      {route.tab === 'curriculum' && <Syllabus key={cls.id} entry={entry} />}
      {route.tab === 'materials' && <Materials entry={entry} itemId={route.item} open={open} marked={marked} />}
      {route.tab === 'progress' && <ProgressTab entry={entry} open={open} deadlines={deadlines} />}
      {route.tab === 'work' && <Work entry={entry} marked={marked} />}
    </div>
  )
}

function Dashboard({ classes, go }) {
  const [show, setShow] = useState(() => (classes.some((c) => c.phase === 'active') || !classes.length ? 'active' : 'completed'))
  const [query, setQuery] = useState('')
  const [joining, setJoining] = useState(false)
  const count = (k) => classes.filter((c) => c.phase === k).length
  const list = classes.filter((c) => c.phase === show && `${classTitle(c.cls)} ${c.cls.subject} ${c.cls.code} ${educatorOf(c.cls).name}`.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <button type="button" onClick={() => setJoining(true)} className={`font-medium text-night underline underline-offset-4 ${ring}`}>Join a class</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Tabs label="Filter classes" value={show} onChange={setShow} options={[['active', `Active (${count('active')})`], ['completed', `Completed (${count('completed')})`], ['archived', `Archived (${count('archived')})`]]} />
        <label className="ml-auto flex h-11 items-center gap-2.5 rounded-full border border-night/8 bg-white px-4 focus-within:border-night max-sm:w-full sm:w-56">
          <Search size={16} aria-hidden className="text-night/45" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search classes" aria-label="Search classes" className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
        </label>
      </div>
      <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => {
          const { cls, progress, next, doc } = c
          const { materials, work, curriculum } = c.fresh
          const total = materials.length + work.length + curriculum.length
          const news = [many(materials.length, 'material'), work.length > 0 && `${work.length} ${work.length === 1 ? 'quiz' : 'quizzes'}`, curriculum.length > 0 && 'curriculum'].filter(Boolean)
          /* the card opens where the new things are */
          const start = materials.length ? 'materials' : work.length ? 'work' : curriculum.length ? 'curriculum' : 'overview'
          return (
            <li key={cls.id} className={`relative flex flex-col rounded-3xl p-5 ${tones[cls.tone]} ${total ? 'ring-2 ring-rotation-2' : ''}`}>
              {total > 0 && <span aria-hidden className="absolute -top-2.5 -right-2 grid h-8 min-w-8 place-items-center rounded-full bg-rotation-2 px-2 text-sm font-bold text-night tabular-nums shadow-sm">{total}</span>}
              <p className="text-sm text-night/60">{cls.code}, section {cls.section}</p>
              <h3 className="mt-2 font-display text-lg leading-snug font-semibold tracking-tight"><button type="button" onClick={() => go(cls.id, start)} className={`text-left after:absolute after:inset-0 after:rounded-3xl ${ring}`}>{cls.subject}</button></h3>
              <p className="text-sm text-night/65">{cls.name}</p>
              {total > 0 && <p className="mt-2 self-start rounded-full bg-night px-3 py-1 text-xs font-semibold text-ink">New: {news.join(', ')}</p>}
              <p className="mt-1 text-sm">{educatorOf(cls).name}</p>
              <p className="text-xs text-night/55">{cls.academicYear}, semester {cls.semester}</p>
              <div className="mt-3"><p className="mb-1 flex justify-between text-xs"><span>Learning progress</span><span className="tabular-nums">{progress.percent}%</span></p><Progress value={progress.percent} label={`Progress in ${cls.subject}`} /></div>
              <dl className="mt-3 space-y-1 text-sm">
                {[['Attendance', c.attendance == null ? 'Not recorded' : `${c.attendance}%`], ['Next lecture', next ? niceWhen(`${next.date}T${next.start}`) : 'Not scheduled'], ['Curriculum', doc ? 'Published' : 'Not published']].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-night/55">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
              </dl>
            </li>
          )
        })}
      </ul>
      {!list.length && <p className={empty}>{classes.length ? 'No classes match.' : 'You are not enrolled in a class yet. It appears here once your educator adds you and publishes it.'}</p>}
      {joining && <JoinClass onClose={() => setJoining(false)} />}
    </div>
  )
}
