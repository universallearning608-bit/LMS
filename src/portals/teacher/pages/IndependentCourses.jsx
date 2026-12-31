/* Independent courses: the instructor's own courses, published to the Course Gallery. Not tied to classes. */
import { Archive, ArchiveRestore, Copy, Eye, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Tabs, ring } from '../../../components/portal/ui'
import { STATUS, VISIBILITY, blankContent, isComplete, lessonsOf, progressOf, uid } from '../../../courses/model'
import { update, updateCourse, useCourses } from '../../../courses/store'
import { Cover, Meta } from '../../../courses/ui'
import Manage from '../components/independent/Manage'
import Preview from '../components/independent/Preview'
import Studio from '../components/independent/Studio'
import { Chip, Empty, Search, Stats } from '../components/kit'
import { confirm, toast } from '../services/notify'
import { faculty, tenant } from '../services/tenant'

const read = () => Object.fromEntries(new URLSearchParams(window.location.search))

export default function IndependentCourses() {
  const { courses, enrolments } = useCourses()
  const [route, setRoute] = useState(read)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const mine = courses.filter((c) => c.ownerId === faculty.id)
  const course = mine.find((c) => c.id === route.id)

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

  if (course && route.view === 'studio') return <Studio key={course.id} course={course} step={Number(route.step) || 0} go={go} />
  if (course && route.view === 'preview') return <Preview content={course.content} back={() => go()} />
  if (course && route.view === 'manage') return <Manage course={course} go={go} />

  const create = () => {
    const id = uid()
    const instructor = { name: faculty.name, headline: `${faculty.designation}, ${faculty.department}`, institution: tenant.name, credentials: '', bio: '' }
    update((s) => { s.courses.unshift({ id, ownerId: faculty.id, institutionId: tenant.id, status: 'draft', listed: false, content: blankContent(instructor), live: null, version: 0, versions: [], announcements: [], updatedAt: new Date().toISOString() }) })
    go({ id, view: 'studio' })
  }
  const duplicate = (c) => {
    update((s) => { s.courses.unshift({ ...structuredClone(c), id: uid(), status: 'draft', listed: false, live: null, submitted: null, version: 0, versions: [], announcements: [], reviewNote: '', content: { ...structuredClone(c.content), title: `${c.content.title || 'Untitled'} (copy)` }, updatedAt: new Date().toISOString() }) })
    toast('Copy created as a draft')
  }
  const archive = async (c) => {
    if (!(await confirm('Archive this course?', 'It leaves the students’ Self-paced courses. Enrolments, progress and versions are kept.', 'Archive'))) return
    updateCourse(c.id, (x) => { x.status = 'archived'; x.listed = false; x.submitted = null })
    toast('Course archived')
  }
  const remove = async (c) => {
    if (!(await confirm('Delete this draft?', 'It has never been published. This cannot be undone.', 'Delete'))) return
    update((s) => { s.courses = s.courses.filter((x) => x.id !== c.id) })
    toast('Draft deleted')
  }

  const enrolled = enrolments.filter((e) => e.status === 'active' && mine.some((c) => c.id === e.courseId))
  const measured = enrolled.map((e) => { const c = mine.find((x) => x.id === e.courseId); const content = c.live ?? c.content; return { done: isComplete(content, e), percent: progressOf(content, e).percent } })
  const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0)
  const shown = mine.filter((c) => (filter === 'all' ? c.status !== 'archived' : c.status === filter) && (c.content.title || 'untitled').toLowerCase().includes(search.toLowerCase()))
  const action = `inline-flex h-9 items-center gap-1.5 rounded-full border border-night/12 px-3 text-xs font-medium hover:border-night/40 ${ring}`

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-night/55">Your own courses, open to learners beyond your classes.</p>
        <Button onClick={create}><Plus size={15} aria-hidden /> Create course</Button>
      </div>
      <Stats items={[['Courses', mine.filter((c) => c.status !== 'archived').length], ['Enrolments', enrolled.length], ['Completion rate', `${measured.length ? Math.round((measured.filter((m) => m.done).length / measured.length) * 100) : 0}%`], ['Average progress', `${average(measured.map((m) => m.percent))}%`]]} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs label="Course status" value={filter} onChange={setFilter} options={[['all', 'All'], ...Object.entries(STATUS).map(([k, [t]]) => [k, `${t} (${mine.filter((c) => c.status === k).length})`])]} />
        <Search value={search} onChange={setSearch} label="Search your courses" />
      </div>
      {!shown.length && <Empty>No courses here. Create one, or choose another tab.</Empty>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((c) => {
          const people = enrolments.filter((e) => e.courseId === c.id)
          const waiting = people.filter((e) => e.status === 'pending').length
          const changed = c.status === 'published' && JSON.stringify(c.content) !== JSON.stringify(c.live)
          return (
            <article key={c.id} className="flex flex-col overflow-hidden rounded-3xl border border-night/8 bg-white">
              <Cover content={c.content} />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex flex-wrap gap-1.5"><Chip tone={STATUS[c.status][1]}>{STATUS[c.status][0]}</Chip>{changed && <Chip tone="warn">Unpublished changes</Chip>}{waiting > 0 && <Chip tone="warn">{waiting} to approve</Chip>}</div>
                <h3 className="font-display text-base leading-snug font-semibold">{c.content.title || 'Untitled course'}</h3>
                <Meta content={c.content} />
                <p className="text-xs text-night/55">{people.filter((e) => e.status === 'active').length} enrolled, {lessonsOf(c.content).length ? VISIBILITY[c.content.settings.visibility] : 'no lessons yet'}</p>
                {c.reviewNote && <p className="rounded-2xl bg-warning/25 px-3 py-2 text-xs">Reviewer: {c.reviewNote}</p>}
                <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                  {c.status === 'archived'
                    ? <button type="button" className={action} onClick={() => { updateCourse(c.id, (x) => { x.status = 'draft' }); toast('Restored as a draft') }}><ArchiveRestore size={13} aria-hidden /> Restore</button>
                    : <button type="button" className={`${action} !border-night !bg-night text-ink`} onClick={() => go({ id: c.id, view: 'studio' })}><Pencil size={13} aria-hidden /> Edit</button>}
                  <button type="button" className={action} onClick={() => go({ id: c.id, view: 'preview' })}><Eye size={13} aria-hidden /> Preview</button>
                  <button type="button" className={action} onClick={() => go({ id: c.id, view: 'manage' })}><Users size={13} aria-hidden /> Manage</button>
                  <button type="button" className={action} onClick={() => duplicate(c)}><Copy size={13} aria-hidden /> Duplicate</button>
                  {c.status !== 'archived' && <button type="button" className={action} onClick={() => archive(c)}><Archive size={13} aria-hidden /> Archive</button>}
                  {!c.version && !people.length && <button type="button" className={action} onClick={() => remove(c)}><Trash2 size={13} aria-hidden /> Delete</button>}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
