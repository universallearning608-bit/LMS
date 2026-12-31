/* A class's home: where to carry on, the path through its units, what it teaches, and what is around it. */
import { ArrowRight, Check, ChevronDown, Lock, Mail, MessageSquare, Play } from 'lucide-react'
import { ICONS } from '../../../../content/icons'
import { TYPES } from '../../../../content/model'
import { cleanDoc } from '../../../../curriculum/model'
import { cloCode } from '../../../../curriculum/obe'
import { niceDate, niceWhen, nowLocal } from '../../../teacher/lib/grades'
import { classLink, educatorOf, noticesOf, unitTree } from '../../services/learning'
import { Initials } from '../deco'
import { useMyAssignments } from '../myAssignments'
import { ring } from '../ui'

const link = `font-medium underline underline-offset-4 ${ring}`
const panel = 'rounded-3xl border border-night/8 bg-white p-5 sm:p-6'
const title = 'font-display text-lg font-semibold tracking-tight'
const muted = 'text-sm text-night/55'
const clock = (t) => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

export default function Overview({ entry, deadlines, open }) {
  const { cls, sid, doc, progress, resume } = entry
  const teacher = educatorOf(cls)
  const d = doc && cleanDoc(doc)
  const archived = cls.status === 'archived'
  const units = unitTree(cls, sid).map((u) => ({ ...u, rows: u.topics.flatMap((t) => t.rows) }))
  const here = !archived && resume.item ? units.find((u) => u.rows.some((r) => r.item.id === resume.item.id)) : null
  const notices = noticesOf(cls).slice(0, 3)
  const work = useMyAssignments().filter((r) => r.c.id === cls.id)
  const toDo = work.filter((r) => r.todo).length
  /* lectures and quiz deadlines in one list, soonest first */
  const agenda = [
    ...(archived ? [] : cls.sessions.filter((s) => s.status !== 'cancelled' && `${s.date}T${s.end || s.start}` >= nowLocal())
      .map((s) => ({ key: s.id, at: `${s.date}T${s.start}`, name: s.title || s.type || 'Lecture', note: `${clock(s.start)}, ${s.room || s.delivery}` }))),
    ...deadlines.map((x) => ({ key: x.key, at: x.at, name: x.title, note: `Due ${niceWhen(x.at)}`, href: x.href })),
  ].sort((a, b) => a.at.localeCompare(b.at)).slice(0, 4)

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        <section aria-label="Learning path" className={panel}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className={title}>Your learning path</h3>
            <p className={muted}>{units.length} unit{units.length === 1 ? '' : 's'}, {progress.done} of {progress.total} lessons done</p>
          </div>
          {!units.length && <p className={`mt-3 ${muted}`}>No units have been published yet.</p>}
          <ol className="mt-5">
            {units.map((u, i) => {
              const done = u.rows.filter((r) => r.r?.done).length
              const complete = u.rows.length > 0 && done === u.rows.length
              const current = u === here
              return (
                <li key={u.title} className="relative pb-5 pl-12 last:pb-0">
                  {i < units.length - 1 && <span aria-hidden className={`absolute top-9 bottom-0 left-[1.0625rem] w-0.5 ${complete ? 'bg-night' : 'bg-night/10'}`} />}
                  <span aria-hidden className={`absolute top-0 left-0 grid size-9 place-items-center rounded-full font-display text-sm font-bold ${complete ? 'bg-night text-mint' : current ? 'bg-mint ring-4 ring-mint/30' : 'border-2 border-night/12 text-night/50'}`}>{complete ? <Check size={17} /> : i + 1}</span>
                  <details open={current || (!here && i === 0)} className="group">
                    <summary className={`flex min-h-9 cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden ${ring}`}>
                      <span className="min-w-0 flex-1">
                        <span className="block leading-snug font-semibold">{u.title}</span>
                        <span className="block text-xs text-night/55">{u.rows.length ? `${done} of ${u.rows.length} lessons` : 'Lessons not published yet'}{current && ', you are here'}</span>
                      </span>
                      {u.rows.length > 0 && <ChevronDown size={17} aria-hidden className="mt-1 shrink-0 text-night/40 transition-transform group-open:rotate-180" />}
                    </summary>
                    {u.rows.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {u.rows.map(({ item, lock, r }) => {
                          const next = current && item.id === resume.item.id
                          const Icon = lock ? Lock : r?.done ? Check : next ? Play : ICONS[item.type]
                          return (
                            <li key={item.id}>
                              <button type="button" disabled={Boolean(lock)} onClick={() => open('materials', item.id)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left disabled:opacity-55 ${next ? 'bg-night text-ink' : 'hover:bg-night/5'} ${ring}`}>
                                <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full ${next ? 'bg-mint text-night' : r?.done ? 'bg-mint/30' : 'bg-night/6'}`}><Icon size={14} /></span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-medium">{item.title}</span>
                                  <span className="block truncate text-xs opacity-60">{lock || TYPES[item.type]?.label || TYPES[item.type]?.name || item.type}</span>
                                </span>
                                {next && <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-mint">{progress.opened ? 'Continue' : 'Start'} <ArrowRight size={13} aria-hidden /></span>}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </details>
                </li>
              )
            })}
          </ol>
        </section>

        <section aria-label="What you will learn" className={panel}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className={title}>What you will learn</h3>
            {d && <a className={`text-sm ${link}`} href={classLink(cls, 'curriculum')}>Full syllabus</a>}
          </div>
          {cls.description && <p className="mt-2 text-sm text-night/70">{cls.description}</p>}
          {!d && <p className={`mt-3 ${muted}`}>The curriculum is not published yet.</p>}
          {d && !d.objectives.length && !d.clos.length && <p className={`mt-3 ${muted}`}>These are in the <a className={link} href={classLink(cls, 'curriculum')}>curriculum document</a>.</p>}
          {d?.objectives.length > 0 && <ul className="mt-3 space-y-2">{d.objectives.map((o, i) => <li key={i} className="flex gap-2.5 text-sm"><Check size={16} aria-hidden className="mt-0.5 shrink-0 text-mint-deep" />{o}</li>)}</ul>}
          {d?.clos.length > 0 && (
            <>
              <h4 className="mt-5 mb-2 text-xs font-semibold text-night/55">Course outcomes</h4>
              <ul className="grid gap-2 sm:grid-cols-2">
                {d.clos.map((c, i) => (
                  <li key={c.id} className="rounded-2xl bg-night/4 p-3.5">
                    <span className="rounded-md bg-night px-1.5 py-0.5 text-[11px] font-bold text-mint">{cloCode(i)}</span>
                    <p className="mt-2 text-sm leading-snug">{c.text}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <div className="space-y-4">
        <a href={`/student/assignments?class=${cls.id}`} className={`group flex items-center gap-4 rounded-3xl p-5 ${toDo ? 'bg-rotation-2/20' : 'bg-mint/25'} ${ring}`}>
          <span className="font-display text-4xl font-bold tabular-nums">{toDo}</span>
          <span className="min-w-0 flex-1 text-sm leading-snug"><span className="block font-semibold">{toDo === 1 ? 'Assignment to submit' : 'Assignments to submit'}</span><span className="block text-xs text-night/55">{work.length} set in this class</span></span>
          <ArrowRight size={18} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-1" />
        </a>

        <section aria-label="Coming up" className={panel}>
          <h3 className={title}>Coming up</h3>
          {!agenda.length && <p className={`mt-2 ${muted}`}>Nothing scheduled.</p>}
          <ol className="mt-3 space-y-3">
            {agenda.map((x) => (
              <li key={x.key} className="flex gap-3">
                <span className="w-11 shrink-0 text-center leading-none">
                  <span className="block font-display text-xl font-bold tabular-nums">{new Date(x.at).getDate()}</span>
                  <span className="text-[11px] text-night/50">{new Date(x.at).toLocaleDateString('en-GB', { month: 'short' })}</span>
                </span>
                <span className={`min-w-0 flex-1 border-l-2 pl-3 ${x.href ? 'border-rotation-2' : 'border-night/12'}`}>
                  {x.href ? <a href={x.href} className={`block text-sm ${link}`}>{x.name}</a> : <span className="block text-sm font-medium">{x.name}</span>}
                  <span className="block text-xs text-night/55">{x.note}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-label="Educator" className={panel}>
          <div className="flex items-center gap-3">
            <Initials name={teacher.name} className="size-12 text-sm" />
            <p className="min-w-0"><span className="block truncate font-semibold">{teacher.name}</span><span className="block text-xs text-night/55">{[teacher.designation, teacher.department].filter(Boolean).join(', ')}</span></p>
          </div>
          <div className="mt-4 flex gap-2">
            <a href="/student/messages" className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-night text-sm font-medium text-ink ${ring}`}><MessageSquare size={15} aria-hidden /> Message</a>
            {teacher.email && <a href={`mailto:${teacher.email}`} aria-label={`Email ${teacher.name}`} title={teacher.email} className={`grid size-10 shrink-0 place-items-center rounded-full border border-night/12 ${ring}`}><Mail size={16} aria-hidden /></a>}
          </div>
        </section>

        <section aria-label="Announcements" className={panel}>
          <h3 className={title}>Announcements</h3>
          {!notices.length && <p className={`mt-2 ${muted}`}>No announcements for this class.</p>}
          <ul className="mt-2 divide-y divide-night/8">
            {notices.map((p) => (
              <li key={p.id} className="py-2.5">
                {archived ? <span className="text-sm font-medium">{p.title}</span> : <a className={`text-sm ${link}`} href={`/student/announcements?item=${p.id}`}>{p.title}</a>}
                <span className="block text-xs text-night/50">{niceDate(p.at.slice(0, 10))}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
