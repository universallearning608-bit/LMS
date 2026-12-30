/* The Course Gallery and the learner's own courses. Separate from class enrolments under Classes. */
import { ArrowLeft, Bookmark, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Progress, Tabs, ring } from '../../../components/portal/ui'
import { colleges, defaultCollege } from '../../../auth/colleges'
import Detail from '../../../courses/Detail'
import Player from '../../../courses/Player'
import { CATEGORIES, LANGUAGES, LEVELS, accessProblem, canSee, isComplete, lessonsOf, progressOf, uid } from '../../../courses/model'
import { update, useCourses } from '../../../courses/store'
import { Cover, Meta, priceOf } from '../../../courses/ui'
import { student } from '../data'

const me = { id: student.register, name: student.name, institutionId: defaultCollege, institution: colleges[defaultCollege].name }
const read = () => Object.fromEntries(new URLSearchParams(window.location.search))
const select = `h-10 rounded-full border border-night/12 bg-white px-4 text-sm ${ring}`

export default function CourseGallery() {
  const { courses, enrolments, threads } = useCourses()
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const back = () => setRoute(read())
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  const go = (next = {}) => {
    const query = new URLSearchParams(next).toString()
    window.history.pushState(null, '', query ? `?${query}` : window.location.pathname)
    setRoute(next)
    window.scrollTo(0, 0)
  }

  const mine = enrolments.filter((e) => e.studentId === me.id)
  const recordOf = (id) => mine.find((e) => e.courseId === id)
  const course = courses.find((c) => c.id === (route.learn ?? route.course))
  const record = course && recordOf(course.id)
  const problem = record && course.live ? accessProblem(course.live, record) : ''

  if (route.learn && record && course.listed && !problem) return (
    <Player key={course.id} content={course.live} record={record} start={route.lesson} announcements={course.announcements}
      threads={threads.filter((t) => t.courseId === course.id)}
      peers={(lesson) => enrolments.filter((e) => e.courseId === course.id && e.studentId !== me.id && e.progress[lesson.id]?.response).map((e) => ({ name: e.name, text: e.progress[lesson.id].response }))}
      change={(fn) => update((s) => fn(s.enrolments.find((e) => e.id === record.id)))}
      onAsk={(q) => update((s) => { s.threads.unshift({ ...q, courseId: course.id, studentId: me.id, name: me.name, at: new Date().toISOString(), replies: [], resolved: false }) })}
      back={() => go({ course: course.id })} />
  )

  if (course && (canSee(course, me.institutionId) || record) && course.live) {
    const needed = courses.find((c) => c.id === course.live.settings.requires)
    const before = needed && recordOf(needed.id)
    const blocked = needed?.live && !(before && isComplete(needed.live, before))
    const enrol = () => {
      const approval = course.live.settings.enrolment === 'approval'
      update((s) => { s.enrolments.push({ id: uid(), courseId: course.id, studentId: me.id, name: me.name, institution: me.institution, status: approval ? 'pending' : 'active', at: new Date().toISOString(), progress: {}, attempts: {}, bookmarks: [], last: '' }) })
      if (!approval) go({ learn: course.id })
    }
    return (
      <div className="space-y-3">
        <Button variant="light" onClick={() => go()}><ArrowLeft size={15} aria-hidden /> Course Gallery</Button>
        <Detail content={course.live} students={enrolments.filter((e) => e.courseId === course.id && e.status === 'active').length}
          action={(
            <div className="space-y-2 text-center">
              {!record && <p className="font-display text-2xl font-bold">{priceOf(course.live)}</p>}
              {!course.listed ? <p className="text-sm text-night/65">This course is not available right now.</p>
                : record ? (problem ? <p className="text-sm font-medium">{problem}</p> : <Button className="w-full" onClick={() => go({ learn: course.id })}>{record.last ? 'Resume learning' : 'Start learning'}</Button>)
                  : (
                    <>
                      <Button className="w-full" disabled={blocked} onClick={enrol}>{course.live.settings.enrolment === 'approval' ? 'Request to enrol' : 'Enrol now'}</Button>
                      {blocked && <button type="button" onClick={() => go({ course: needed.id })} className="text-sm underline">Complete “{needed.live.title}” first</button>}
                      {course.live.settings.price === 'paid' && <p className="text-xs text-night/50">Demo: no payment is taken.</p>}
                    </>
                  )}
            </div>
          )} />
      </div>
    )
  }

  return <Browse courses={courses} enrolments={enrolments} mine={mine} view={route.view === 'mine' ? 'mine' : 'explore'} go={go} />
}

function Browse({ courses, enrolments, mine, view, go }) {
  const [filters, setFilters] = useState({ search: '', category: '', level: '', language: '', price: '' })
  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value }))
  const visible = courses.filter((c) => canSee(c, me.institutionId))
  const text = filters.search.trim().toLowerCase()
  const shown = visible.filter(({ live: x }) => (!filters.category || x.category === filters.category)
    && (!filters.level || x.level === filters.level) && (!filters.language || x.language === filters.language) && (!filters.price || x.settings.price === filters.price)
    && `${x.title} ${x.subtitle} ${x.instructor.name} ${x.instructor.institution} ${x.category} ${x.subcategory} ${x.skills.join(' ')}`.toLowerCase().includes(text))
  const own = mine.map((e) => ({ e, c: courses.find((c) => c.id === e.courseId) })).filter((x) => x.c?.live)
  const saved = own.filter(({ e, c }) => c.listed && !accessProblem(c.live, e)).flatMap(({ e, c }) => lessonsOf(c.live).filter((x) => e.bookmarks.includes(x.l.id)).map((x) => ({ c, l: x.l })))
  const dropdown = (key, label, options) => <select aria-label={label} value={filters[key]} onChange={(e) => set(key, e.target.value)} className={select}><option value="">{label}</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>

  return (
    <div className="space-y-3">
      <div className="flex">
        <Tabs label="Courses" value={view} onChange={(v) => go(v === 'mine' ? { view: 'mine' } : {})} options={[['explore', 'Explore'], ['mine', `My learning (${own.length})`]]} />
      </div>

      {view === 'explore' ? (
        <>
          <section className="relative isolate overflow-hidden rounded-3xl bg-night px-5 py-6 text-ink lg:px-8">
            <div aria-hidden className="absolute -top-32 -right-10 -z-10 size-80 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.3),transparent)]" />
            <h2 className="font-display text-2xl font-bold tracking-tight">Learn beyond your timetable</h2>
            <p className="mt-1 text-sm text-ink/65">Courses from instructors across participating institutions.</p>
            <label className="mt-4 flex h-12 max-w-lg items-center gap-2.5 rounded-full bg-white px-5 text-night">
              <Search size={17} aria-hidden className="text-night/45" />
              <input type="search" aria-label="Search courses" placeholder="Search by course, instructor or topic" value={filters.search} onChange={(e) => set('search', e.target.value)} className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
            </label>
          </section>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {['', ...Object.keys(CATEGORIES)].map((c) => <button key={c} type="button" aria-pressed={filters.category === c} onClick={() => set('category', c)} className={`h-9 shrink-0 rounded-full border border-night/10 bg-white px-4 text-sm aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>{c || 'All categories'}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {dropdown('level', 'Any level', LEVELS.map((x) => [x, x]))}
            {dropdown('language', 'Any language', LANGUAGES.map((x) => [x, x]))}
            {dropdown('price', 'Free and paid', [['free', 'Free'], ['paid', 'Paid']])}
            <p className="ml-auto text-sm text-night/55">{shown.length} course{shown.length === 1 ? '' : 's'}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((c) => {
              const x = c.live
              const enrolled = mine.some((e) => e.courseId === c.id)
              return (
                <article key={c.id} className="relative flex flex-col overflow-hidden rounded-3xl border border-night/8 bg-white transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgb(21_22_26/0.45)] motion-reduce:transition-none">
                  <Cover content={x} />
                  <div className="flex flex-1 flex-col gap-1.5 p-4">
                    <h3 className="font-display text-base leading-snug font-bold"><button type="button" onClick={() => go({ course: c.id })} className={`text-left after:absolute after:inset-0 after:rounded-3xl ${ring}`}>{x.title}</button></h3>
                    <p className="line-clamp-2 text-sm text-night/60">{x.subtitle}</p>
                    <p className="text-xs font-medium">{x.instructor.name}<span className="block font-normal text-night/50">{x.instructor.institution}</span></p>
                    <Meta content={x} />
                    <p className="mt-auto flex justify-between pt-2 text-sm"><span className="font-display font-bold">{priceOf(x)}</span><span className="text-xs text-night/50">{enrolled ? 'Enrolled' : `${enrolments.filter((e) => e.courseId === c.id && e.status === 'active').length} enrolled`}</span></p>
                  </div>
                </article>
              )
            })}
          </div>
          {!shown.length && <p className="py-10 text-center text-sm text-night/55">No courses match. Clear the search or a filter.</p>}
        </>
      ) : (
        <>
          {!own.length && <Card><p className="text-sm text-night/60">You have not enrolled in a course yet. Open Explore to find one.</p></Card>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {own.map(({ e, c }) => {
              const p = progressOf(c.live, e)
              const problem = !c.listed ? 'Not available right now.' : accessProblem(c.live, e)
              return (
                <article key={c.id} className="flex flex-col overflow-hidden rounded-3xl border border-night/8 bg-white">
                  <Cover content={c.live} />
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h3 className="font-display text-base leading-snug font-bold">{c.live.title}</h3>
                    <p className="text-xs text-night/55">{c.live.instructor.name}</p>
                    <Progress value={p.percent} label={`${c.live.title} progress`} />
                    <p className="text-xs text-night/55">{p.percent}% complete{isComplete(c.live, e) ? ', finished' : ''}</p>
                    {problem && <p className="text-xs font-medium">{problem}</p>}
                    <div className="mt-auto flex gap-2 pt-1">
                      {!problem && <Button onClick={() => go({ learn: c.id })}>{e.last ? 'Resume' : 'Start'}</Button>}
                      <Button variant="light" onClick={() => go({ course: c.id })}>Details</Button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
          {saved.length > 0 && (
            <Card>
              <h3 className="mb-1 font-display text-lg font-semibold">Saved lessons</h3>
              <ul className="divide-y divide-night/8">{saved.map(({ c, l }) => <li key={c.id + l.id}><button type="button" onClick={() => go({ learn: c.id, lesson: l.id })} className={`flex w-full items-center gap-3 py-3 text-left text-sm ${ring}`}><Bookmark size={15} fill="currentColor" aria-hidden /><span><span className="block font-semibold">{l.title}</span><span className="text-xs text-night/55">{c.live.title}</span></span></button></li>)}</ul>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
