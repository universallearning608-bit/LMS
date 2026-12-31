/* The Classes page: the term at a glance, then one card per class. */
import { ArrowRight, BookOpen, CalendarCheck, CalendarDays, Check, ListChecks, ListTree, Play, Plus, Search, Sparkles, TrendingUp, TriangleAlert, FileQuestion } from 'lucide-react'
import { useState } from 'react'
import { classTitle } from '../../../teacher/lib/classes'
import { niceWhen } from '../../../teacher/lib/grades'
import { tenant } from '../../../teacher/services/tenant'
import { student } from '../../data'
import { educatorOf } from '../../services/learning'
import { Rings } from '../deco'
import JoinClass from '../JoinClass'
import { Button, Progress, Tabs, ring, tones } from '../ui'

/* the strong colour that goes with each soft class tone */
const accent = { mint: 'bg-mint', sky: 'bg-rotation-3', butter: 'bg-rotation-1', lilac: 'bg-rotation-4' }
const arc = { sky: 'stroke-rotation-3', butter: 'stroke-rotation-1' }

export default function ClassesHome({ classes, go }) {
  const [show, setShow] = useState(() => (classes.some((c) => c.phase === 'active') || !classes.length ? 'active' : 'completed'))
  const [query, setQuery] = useState('')
  const [joining, setJoining] = useState(false)
  const count = (k) => classes.filter((c) => c.phase === k).length
  const list = classes.filter((c) => c.phase === show && `${classTitle(c.cls)} ${c.cls.subject} ${c.cls.code} ${educatorOf(c.cls).name}`.toLowerCase().includes(query.trim().toLowerCase()))

  const active = classes.filter((c) => c.phase === 'active')
  const sum = (find) => active.reduce((n, c) => n + find(c), 0)
  const marked = active.filter((c) => c.attendance != null)
  const done = sum((c) => c.progress.done)
  const total = sum((c) => c.progress.total)
  const average = marked.length ? Math.round(marked.reduce((n, c) => n + c.attendance, 0) / marked.length) : null
  const short = marked.filter((c) => c.attendance < c.cls.rules.shortage).length
  const updates = sum((c) => c.fresh.materials.length + c.fresh.work.length + c.fresh.curriculum.length)
  /* each figure, with what it means for the student on hover */
  const stats = [
    { name: 'Classes', value: active.length, note: `${student.semester}, ${tenant.academicYear}`, icon: BookOpen, tone: 'mint' },
    { name: 'Lessons done', value: done, of: total, note: total ? `${total - done} still to go` : 'No lessons published yet', icon: ListChecks, tone: 'sky', ring: total ? Math.round((done / total) * 100) : 0 },
    { name: 'Attendance', value: average == null ? 'None yet' : `${average}%`, note: short ? `${short} ${short === 1 ? 'class is' : 'classes are'} low` : average == null ? 'No classes marked' : 'All on track', icon: CalendarCheck, tone: 'butter', ring: average ?? 0, alert: short > 0 },
    { name: 'Updates', value: updates, note: updates ? 'Across your classes' : 'You are all caught up', icon: Sparkles, tone: 'lilac' },
  ]

  return (
    <div className="space-y-6">
      <section aria-label="This term">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-3xl font-bold tracking-tight">My classes</h2>
            <p className="mt-1 text-sm text-night/55">{student.programme}, {student.section} · {student.semester}, {tenant.academicYear}</p>
          </div>
          <Button onClick={() => setJoining(true)}><Plus size={16} aria-hidden /> Join a class</Button>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-night/8 bg-night/8 shadow-sm shadow-night/5 lg:grid-cols-4">
          {stats.map(({ name, value, of, note, icon: Icon, tone, ring: percent, alert }) => (
            <div key={name} className="flex items-center gap-3.5 bg-white px-4 py-3.5">
              <span aria-hidden className="relative grid size-12 shrink-0 place-items-center">
                {percent != null && (
                  <svg viewBox="0 0 48 48" fill="none" strokeWidth="3" className="absolute inset-0 size-full -rotate-90">
                    <circle cx="24" cy="24" r="22" className="stroke-night/8" />
                    {percent > 0 && <circle cx="24" cy="24" r="22" pathLength="100" strokeDasharray={`${percent} 100`} strokeLinecap="round" className={arc[tone]} />}
                  </svg>
                )}
                <span className={`grid size-9.5 place-items-center rounded-full ${tones[tone]}`}><Icon size={17} strokeWidth={1.8} /></span>
              </span>
              <div className="min-w-0">
                <div className="flex flex-row-reverse items-baseline justify-end gap-1.5">
                  <dt className="truncate text-sm font-medium text-night/70">{name}</dt>
                  <dd className="font-display text-2xl leading-none font-bold tracking-tight tabular-nums">{value}{of != null && <span className="text-sm font-semibold text-night/35">/{of}</span>}</dd>
                </div>
                <dd className={`mt-1.5 flex items-center gap-1.5 text-xs ${alert ? 'font-medium text-night' : 'text-night/50'}`}>
                  {alert && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-rotation-2" />}<span className="truncate">{note}</span>
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="All classes">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Tabs label="Filter classes" value={show} onChange={setShow} options={[['active', `Active (${count('active')})`], ['completed', `Completed (${count('completed')})`], ['archived', `Archived (${count('archived')})`]]} />
          <label className="ml-auto flex h-11 items-center gap-2.5 rounded-full border border-night/8 bg-white px-4 focus-within:border-night max-sm:w-full sm:w-72">
            <Search size={16} aria-hidden className="text-night/45" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by subject or teacher" aria-label="Search classes" className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
          </label>
        </div>
        <ul key={show} className="grid grid-cols-1 gap-4 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none sm:grid-cols-2 lg:grid-cols-3 starting:translate-y-2 starting:opacity-0">
          {list.map((c) => <ClassCard key={c.cls.id} entry={c} go={go} />)}
        </ul>
        {!list.length && <p className="rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55">{classes.length ? 'No classes match.' : 'You are not enrolled in a class yet. It appears here once your educator adds you and publishes it.'}</p>}
      </section>
      {joining && <JoinClass onClose={() => setJoining(false)} />}
    </div>
  )
}

function ClassCard({ entry, go }) {
  const { cls, sid, items, progress, next, resume, attendance } = entry
  const { materials, work, curriculum } = entry.fresh
  const total = materials.length + work.length + curriculum.length
  const teacher = educatorOf(cls)
  const low = attendance != null && attendance < cls.rules.shortage
  /* the card opens where the new things are */
  const start = materials.length ? 'materials' : work.length ? 'work' : curriculum.length ? 'curriculum' : 'overview'
  const links = [
    ['curriculum', 'Syllabus', ListTree, curriculum.length],
    ['materials', 'Materials', BookOpen, materials.length],
    ['work', 'Quizzes', FileQuestion, work.length],
    ['progress', 'Progress', TrendingUp, 0],
  ]

  return (
    <li onClick={(e) => !e.target.closest('button') && !window.getSelection().toString() && go(cls.id, start)} className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-night/8 bg-white [&_button]:cursor-pointer transition-[translate,box-shadow,border-color] duration-300 ease-out focus-within:border-night/25 hover:-translate-y-1.5 hover:border-night/20 hover:shadow-xl hover:shadow-night/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className={`relative overflow-hidden px-4 py-4 ${tones[cls.tone]}`}>
        <span aria-hidden className={`absolute inset-x-0 top-0 h-1 origin-top transition-transform duration-300 ease-out group-hover:scale-y-[1.75] motion-reduce:transition-none ${accent[cls.tone]}`} />
        <Rings className="-right-10 -bottom-20 size-40 text-night/10 transition-transform duration-500 ease-out group-hover:-translate-x-2 group-hover:-translate-y-2 group-hover:scale-125 motion-reduce:transition-none motion-reduce:group-hover:transform-none" />
        <div className="relative flex items-center justify-between gap-3">
          <p className="rounded-full bg-white/75 px-2.5 py-0.5 text-xs font-semibold">{cls.code}<span className="font-normal text-night/55">, section {cls.section}</span></p>
          {total > 0 && <p className="rounded-full bg-night px-2.5 py-0.5 text-xs font-semibold text-ink">{total} new</p>}
        </div>
        <h3 className="relative mt-3 truncate font-display text-lg leading-tight font-bold tracking-tight">
          <button type="button" onClick={() => go(cls.id, start)} className={`text-left after:absolute after:-inset-x-4 after:-top-12 after:-bottom-4 ${ring}`}>{cls.subject}</button>
        </h3>
        <p className="relative truncate text-xs text-night/60">{teacher.name}</p>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="mb-1.5 flex justify-between gap-3 text-xs"><span className="text-night/60">{progress.done} of {progress.total} lessons done</span><span className="font-semibold tabular-nums">{progress.percent}%</span></p>
          <Progress value={progress.percent} label={`Progress in ${cls.subject}`} />
        </div>

        {resume.item && cls.status !== 'archived' ? (
          <button type="button" onClick={() => go(cls.id, 'materials', resume.item.id)} className={`group/resume flex min-h-14 items-center gap-3 rounded-xl bg-night/5 px-3 py-2 text-left transition-colors duration-300 ease-out hover:bg-night/9 ${ring}`}>
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-night text-mint transition-transform duration-300 ease-out group-hover:scale-110 group-hover/resume:scale-120 motion-reduce:transition-none"><Play size={12} fill="currentColor" /></span>
            <span className="min-w-0 flex-1"><span className="block text-[11px] text-night/55">{progress.opened ? 'Continue learning' : 'Start learning'}</span><span className="block truncate text-sm font-semibold">{resume.item.title}</span></span>
          </button>
        ) : (
          <p className="flex min-h-14 items-center gap-3 rounded-xl bg-night/5 px-3 py-2 text-sm text-night/60">
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-white"><Check size={14} /></span>
            {!items.length ? 'No lessons published yet' : progress.done === progress.total ? 'All lessons done' : 'No lesson is open right now'}
          </p>
        )}

        <div className="mt-auto space-y-1.5 text-xs text-night/60">
          <p className={`flex items-center gap-2 ${low ? 'font-medium text-night' : ''}`}>
            {low ? <TriangleAlert size={14} aria-hidden className="text-rotation-2" /> : <CalendarCheck size={14} aria-hidden />}
            {attendance == null ? 'No attendance yet' : `${attendance}% attendance`}{low && `, below ${cls.rules.shortage}%`}
          </p>
          <p className="flex items-center gap-2"><CalendarDays size={14} aria-hidden /> {next ? `Next lecture ${niceWhen(`${next.date}T${next.start}`)}` : 'No lecture scheduled'}</p>
        </div>
      </div>

      <div className="relative grid grid-cols-4 border-t border-night/8">
        {links.map(([tab, name, Icon, n]) => (
          <button key={tab} type="button" onClick={() => go(cls.id, tab)} className={`group/link flex h-13 flex-col items-center justify-center gap-1 text-[11px] text-night/65 transition-colors duration-200 ease-out hover:bg-night/5 hover:text-night ${ring} focus-visible:-outline-offset-2`}>
            <span className="relative transition-transform duration-200 ease-out group-hover/link:-translate-y-0.5 motion-reduce:transition-none"><Icon size={16} strokeWidth={1.7} aria-hidden />{n > 0 && <span className="absolute -top-2 -right-3 grid h-4 min-w-4 place-items-center rounded-full bg-rotation-2 px-1 text-[10px] leading-none font-bold text-night tabular-nums">{n}<span className="sr-only"> new</span></span>}</span>
            {name}
          </button>
        ))}
      </div>
    </li>
  )
}
