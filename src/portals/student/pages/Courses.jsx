/* Academic classes: the student's cards, and the learning space of the one they open.
   Independent courses are in the Gallery. */
import { ArrowLeft, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { nowLocal } from '../../teacher/lib/grades'
import ClassesHome from '../components/class/ClassesHome'
import Materials from '../components/class/Materials'
import Overview from '../components/class/Overview'
import ProgressTab from '../components/class/ProgressTab'
import Syllabus from '../components/class/Syllabus'
import Work from '../components/class/Work'
import { standing } from '../components/Assessments'
import { Button, ring, tones } from '../components/ui'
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
  if (!entry) return <ClassesHome classes={classes} go={go} />

  const { cls, progress, resume } = entry
  const deadlines = deadlinesFor(entry)
  const open = (tab, item) => go(cls.id, tab, item)

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => go('')} className={`inline-flex items-center gap-1.5 text-sm text-night/55 hover:text-night ${ring}`}><ArrowLeft size={15} aria-hidden /> All classes</button>
      <section aria-label="Class" className={`overflow-hidden rounded-3xl border border-night/8 ${tones[cls.tone]}`}>
        <div className="flex flex-wrap items-center gap-5 p-5 sm:p-7">
          <div className="min-w-0 flex-1 basis-72">
            <p className="flex flex-wrap gap-1.5 text-xs font-semibold">
              {[cls.code, `Section ${cls.section}`, `Semester ${cls.semester}`, cls.academicYear, cls.status === 'archived' && 'Archived'].filter(Boolean).map((t) => <span key={t} className="rounded-full bg-white/70 px-2.5 py-1">{t}</span>)}
            </p>
            <h2 className="mt-3 font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{cls.subject}</h2>
            <p className="mt-1 text-sm text-night/60">{cls.name}, with {educatorOf(cls).name}</p>
          </div>
          <div className="flex items-center gap-4">
            <div role="img" aria-label={`${progress.percent}% of lessons completed`} className="grid size-20 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--color-night) ${progress.percent}%, rgb(21 22 26 / 0.1) 0)` }}>
              <span className="grid size-16 place-items-center rounded-full bg-white font-display text-lg font-bold tabular-nums">{progress.percent}%</span>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">{progress.done} of {progress.total} lessons</p>
              {resume.item && cls.status !== 'archived' && <Button onClick={() => open('materials', resume.item.id)}><Play size={14} fill="currentColor" aria-hidden /> {progress.opened ? 'Resume learning' : 'Start learning'}</Button>}
            </div>
          </div>
        </div>
        <div role="group" aria-label="Class sections" className="relative flex gap-1 overflow-x-auto bg-white px-3 sm:px-5">
          {tabs.map(([k, t]) => <button key={k} type="button" aria-pressed={route.tab === k} onClick={() => open(k)} className={`flex h-13 shrink-0 items-center border-b-3 border-transparent px-3 text-sm text-night/55 hover:text-night aria-pressed:border-night aria-pressed:font-semibold aria-pressed:text-night ${ring} focus-visible:-outline-offset-4`}>{t}<Count n={entry.fresh[freshKey[k]]?.length} /></button>)}
        </div>
      </section>
      {route.tab === 'overview' && <Overview entry={entry} deadlines={deadlines} open={open} />}
      {route.tab === 'curriculum' && <Syllabus key={cls.id} entry={entry} />}
      {route.tab === 'materials' && <Materials entry={entry} itemId={route.item} open={open} marked={marked} />}
      {route.tab === 'progress' && <ProgressTab entry={entry} open={open} deadlines={deadlines} />}
      {route.tab === 'work' && <Work entry={entry} marked={marked} />}
    </div>
  )
}
