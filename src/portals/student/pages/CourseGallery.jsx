/* The Course Gallery and the learner's own courses. Separate from class enrolments under Classes. */
import { ArrowLeft, ArrowRight, Bookmark, Play, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Progress, Tabs, ring, tones } from '../../../components/portal/ui'
import { colleges, defaultCollege } from '../../../auth/colleges'
import Detail from '../../../courses/Detail'
import Player from '../../../courses/Player'
import { CATEGORIES, LANGUAGES, LEVELS, accessProblem, canSee, isComplete, length, lessonsOf, minutesOf, progressOf, uid } from '../../../courses/model'
import { update, useCourses } from '../../../courses/store'
import { priceOf } from '../../../courses/ui'
import { student } from '../data'

const me = { id: student.register, name: student.name, institutionId: defaultCollege, institution: colleges[defaultCollege].name }
const read = () => Object.fromEntries(new URLSearchParams(window.location.search))
const select = `h-11 rounded-full border border-night/8 bg-white px-4 text-sm transition-colors duration-200 hover:border-night/30 ${ring}`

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
        <Button variant="light" onClick={() => go()}><ArrowLeft size={15} aria-hidden /> Self-paced courses</Button>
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

/* soft tint and its strong partner for each category, the same language as the class cards */
const TINT = { 'Computer Science': 'sky', 'Data and AI': 'lilac', Business: 'mint', Design: 'butter', Engineering: 'mint', 'Personal development': 'butter' }
const ACCENT = { mint: 'bg-mint', sky: 'bg-rotation-3', butter: 'bg-rotation-1', lilac: 'bg-rotation-4' }
const RING = { mint: 'stroke-mint', sky: 'stroke-rotation-3', butter: 'stroke-rotation-1', lilac: 'stroke-rotation-4' }
const toneOf = (content) => TINT[content.category] ?? 'sky'
const SORTS = [['popular', 'Most enrolled'], ['short', 'Shortest first'], ['title', 'A to Z']]
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const nextLesson = (content, record) => lessonsOf(content).find((x) => !record.progress[x.l.id]?.done)?.l
const cardBase = 'group relative flex overflow-hidden rounded-2xl border border-night/8 bg-white transition-[translate,box-shadow,border-color] duration-300 ease-out focus-within:border-night/25 hover:-translate-y-1.5 hover:border-night/20 hover:shadow-xl hover:shadow-night/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0'

/* who the course is from leads a catalog card, the way it does on a course marketplace */
function Provider({ content }) {
  const { institution, name } = content.instructor
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-xl font-display text-sm font-bold ${tones[toneOf(content)]}`}>{institution.split(' ').filter((w) => w !== 'of').map((w) => w[0]).slice(0, 2).join('')}</span>
      <p className="min-w-0"><span className="block truncate text-sm font-semibold">{institution}</span><span className="block truncate text-xs text-night/50">{name}</span></p>
    </div>
  )
}

function CatalogCard({ course, record, learners, go }) {
  const x = course.live
  const percent = record ? progressOf(x, record).percent : 0
  const problem = record ? accessProblem(x, record) : ''
  return (
    <article className={`${cardBase} flex-col p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-3">
        <Provider content={x} />
        <p className="shrink-0 text-xs font-medium text-night/45 max-sm:hidden">{x.category}</p>
      </div>
      <h3 className="mt-4 line-clamp-2 font-display text-xl leading-snug font-bold tracking-tight">
        <button type="button" onClick={() => go({ course: course.id })} className={`text-left after:absolute after:inset-0 after:rounded-2xl ${ring}`}>{x.title}</button>
      </h3>
      {x.subtitle && <p className="mt-1.5 line-clamp-2 text-sm text-night/60">{x.subtitle}</p>}
      {x.skills.length > 0 && (
        <ul aria-label="Skills" className="mt-3 flex flex-wrap gap-1.5">{x.skills.slice(0, 3).map((k) => <li key={k} className="rounded-md bg-night/5 px-2 py-0.5 text-xs text-night/70">{k}</li>)}</ul>
      )}
      <div className="mt-auto pt-4">
        <div className="border-t border-night/8 pt-4">
          {record ? (
            problem ? <p className="text-sm font-medium">{problem}</p> : (
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1"><p className="mb-1.5 text-xs text-night/55">{percent}% complete</p><Progress value={percent} label={`${x.title} progress`} /></div>
                <Button className="relative" onClick={() => go({ learn: course.id })}>{record.last ? 'Continue' : 'Start'}</Button>
              </div>
            )
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-night/55">{x.level} · {length(minutesOf(x))} · {plural(lessonsOf(x).length, 'lesson')}{learners > 0 && ` · ${plural(learners, 'learner')}`}</p>
              <p className="flex shrink-0 items-center gap-2 font-display text-lg font-bold">{priceOf(x)}<ArrowRight size={16} aria-hidden className="transition-transform duration-300 ease-out group-hover:translate-x-1 motion-reduce:transition-none" /></p>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

function Browse({ courses, enrolments, mine, view, go }) {
  const [filters, setFilters] = useState({ search: '', category: '', level: '', language: '', price: '' })
  const [sort, setSort] = useState('popular')
  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value }))
  const clear = () => setFilters({ search: '', category: '', level: '', language: '', price: '' })
  const visible = courses.filter((c) => canSee(c, me.institutionId))
  const text = filters.search.trim().toLowerCase()
  const learnersOf = (id) => enrolments.filter((e) => e.courseId === id && e.status === 'active').length
  const order = {
    popular: (a, b) => learnersOf(b.id) - learnersOf(a.id),
    short: (a, b) => minutesOf(a.live) - minutesOf(b.live),
    title: (a, b) => a.live.title.localeCompare(b.live.title),
  }[sort]
  const shown = visible.filter(({ live: x }) => (!filters.category || x.category === filters.category)
    && (!filters.level || x.level === filters.level) && (!filters.language || x.language === filters.language) && (!filters.price || x.settings.price === filters.price)
    && `${x.title} ${x.subtitle} ${x.instructor.name} ${x.instructor.institution} ${x.category} ${x.subcategory} ${x.skills.join(' ')}`.toLowerCase().includes(text)).sort(order)
  const own = mine.map((e) => ({ e, c: courses.find((c) => c.id === e.courseId) })).filter((x) => x.c?.live)
  const open = ({ e, c }) => c.listed && !accessProblem(c.live, e)
  const current = own.filter((x) => open(x) && !isComplete(x.c.live, x.e))
  const saved = own.filter(open).flatMap(({ e, c }) => lessonsOf(c.live).filter((x) => e.bookmarks.includes(x.l.id)).map((x) => ({ c, l: x.l })))
  const filtered = Object.values(filters).some(Boolean)
  const institutions = new Set(visible.map((c) => c.live.instructor.institution)).size
  const dropdown = (key, label, options) => <select aria-label={label} value={filters[key]} onChange={(e) => set(key, e.target.value)} className={select}><option value="">{label}</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>

  return (
    <div className="space-y-6">
      <header className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight">Self-paced courses</h2>
            <p className="mt-1 max-w-xl text-sm text-night/60">Learn beyond your timetable. Open a course to see its full syllabus before you enrol.</p>
            <p className="mt-2 text-xs font-medium text-night/50">{plural(visible.length, 'course')} · {plural(institutions, 'institution')} · {visible.filter((c) => c.live.settings.price === 'free').length} free</p>
          </div>
          <Tabs label="Courses" value={view} onChange={(v) => go(v === 'mine' ? { view: 'mine' } : {})} options={[['explore', 'Explore'], ['mine', `My learning (${own.length})`]]} />
        </div>
      </header>

      {view === 'explore' ? (
        <>
          {current.length > 0 && !filtered && (
            <section aria-label="Continue learning">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 className="font-display text-lg font-semibold">Continue learning</h3>
                <button type="button" onClick={() => go({ view: 'mine' })} className={`text-sm text-night/55 hover:text-night ${ring}`}>View all</button>
              </div>
              <div className={`grid gap-4 ${current.length > 1 ? 'md:grid-cols-2' : ''}`}>
                {current.slice(0, 2).map(({ e, c }) => {
                  const p = progressOf(c.live, e)
                  const next = nextLesson(c.live, e)
                  return (
                    <article key={c.id} className={`${cardBase} hover:-translate-y-0.5`}>
                      <div className={`grid w-28 shrink-0 place-items-center max-sm:hidden ${tones[toneOf(c.live)]}`}>
                        <div aria-hidden className="relative grid size-16 place-items-center rounded-full bg-white">
                          <svg viewBox="0 0 48 48" fill="none" strokeWidth="4" className="absolute inset-0 size-full -rotate-90">
                            <circle cx="24" cy="24" r="22" className="stroke-night/8" />
                            {p.percent > 0 && <circle cx="24" cy="24" r="22" pathLength="100" strokeDasharray={`${p.percent} 100`} strokeLinecap="round" className={RING[toneOf(c.live)]} />}
                          </svg>
                          <span className="font-display text-sm font-bold tabular-nums">{p.percent}%</span>
                        </div>
                      </div>
                      <div className="min-w-0 flex-1 p-4">
                        <h4 className="truncate font-display font-bold">{c.live.title}</h4>
                        <p className="mt-0.5 truncate text-xs text-night/55">{next ? `Next: ${next.title}` : 'Assessments left to finish'}</p>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <p className="text-xs text-night/55">{p.done} of {p.lessons} lessons</p>
                          <Button onClick={() => go({ learn: c.id })}><Play size={13} fill="currentColor" aria-hidden className="text-mint" /> {e.last ? 'Resume' : 'Start'}</Button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          <section aria-label="All courses" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex h-11 min-w-0 flex-1 basis-64 items-center gap-2.5 rounded-full border border-night/8 bg-white px-4 focus-within:border-night">
                <Search size={16} aria-hidden className="text-night/45" />
                <input type="search" aria-label="Search courses" placeholder="Search by course, instructor or skill" value={filters.search} onChange={(e) => set('search', e.target.value)} className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
              </label>
              {dropdown('level', 'Any level', LEVELS.map((x) => [x, x]))}
              {dropdown('language', 'Any language', LANGUAGES.map((x) => [x, x]))}
              {dropdown('price', 'Free and paid', [['free', 'Free'], ['paid', 'Paid']])}
              <select aria-label="Sort courses" value={sort} onChange={(e) => setSort(e.target.value)} className={select}>{SORTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            </div>
            <div className="flex">
              <Tabs label="Category" value={filters.category} onChange={(v) => set('category', v)} options={['', ...Object.keys(CATEGORIES)].map((c) => [c, <>{c || 'All'} <span className="ml-1 text-xs opacity-55 tabular-nums">{c ? visible.filter((v) => v.live.category === c).length : visible.length}</span></>])} />
            </div>
            <div className="flex items-baseline justify-between gap-3 pt-2">
              <h3 className="font-display text-lg font-semibold">{filters.category || 'All courses'}</h3>
              <p aria-live="polite" className="text-sm text-night/55">{plural(shown.length, 'course')}{filtered && <button type="button" onClick={clear} className={`ml-3 underline ${ring}`}>Clear filters</button>}</p>
            </div>
            <div key={filters.category} className="grid gap-4 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none lg:grid-cols-2 starting:translate-y-2 starting:opacity-0">
              {shown.map((c) => <CatalogCard key={c.id} course={c} record={mine.find((e) => e.courseId === c.id)} learners={learnersOf(c.id)} go={go} />)}
            </div>
            {!shown.length && (
              <div className="rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center">
                <p className="text-sm text-night/55">No courses match your search or filters.</p>
                <Button variant="light" className="mt-3" onClick={clear}>Clear filters</Button>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="grid gap-4 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none sm:grid-cols-2 lg:grid-cols-3 starting:translate-y-2 starting:opacity-0">
            {own.map(({ e, c }) => {
              const p = progressOf(c.live, e)
              const problem = !c.listed ? 'Not available right now.' : accessProblem(c.live, e)
              const next = nextLesson(c.live, e)
              const finished = isComplete(c.live, e)
              return (
                <article key={c.id} className={`${cardBase} flex-col`}>
                  <div className="flex flex-1 flex-col p-5">
                    <Provider content={c.live} />
                    <h3 className="mt-4 mb-4 line-clamp-2 font-display text-lg leading-snug font-bold tracking-tight">{c.live.title}</h3>
                    <p className="mb-1.5 flex justify-between gap-3 text-xs"><span className="text-night/60">{p.done} of {p.lessons} lessons done</span><span className="font-semibold tabular-nums">{p.percent}%</span></p>
                    <Progress value={p.percent} label={`${c.live.title} progress`} />
                    <div className="mt-3 flex min-h-14 flex-col justify-center rounded-xl bg-night/5 px-3 py-2">
                      <p className="text-[11px] text-night/55">{problem ? 'Access' : finished ? 'Course' : 'Up next'}</p>
                      <p className="truncate text-sm font-semibold">{problem || (finished ? 'Finished' : next ? next.title : 'Assessments left to finish')}</p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      {!problem && <Button className="flex-1" onClick={() => go({ learn: c.id })}><Play size={13} fill="currentColor" aria-hidden className="text-mint" /> {e.last ? 'Resume' : 'Start'}</Button>}
                      <Button variant="light" onClick={() => go({ course: c.id })}>Details</Button>
                    </div>
                  </div>
                </article>
              )
            })}
            <button type="button" onClick={() => go()} className={`group flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-night/20 p-6 text-center transition-colors duration-300 ease-out hover:border-night/40 hover:bg-white ${ring}`}>
              <span aria-hidden className="grid size-12 place-items-center rounded-full bg-night text-mint transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"><Search size={18} /></span>
              <span className="font-display text-base font-bold">Find your next course</span>
              <span className="text-sm text-night/55">Browse all {plural(visible.length, 'course')} in the catalog</span>
            </button>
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
