/* This class's quizzes, attendance and lectures. Each opens in its own page, so nothing is kept
   in two places. Assignments are in their own section of the menu. */
import { ArrowRight, BookOpenText, CalendarDays, Video } from 'lucide-react'
import { diary, studentEntry } from '../../../../teaching/model'
import { attendance as attendanceOf, niceDate, niceWhen, nowLocal, presentMarks } from '../../../teacher/lib/grades'
import { standing } from '../Assessments'
import { ring } from '../ui'

const link = `font-medium underline underline-offset-4 ${ring}`
const panel = 'rounded-3xl border border-night/8 bg-white p-5 sm:p-6'
const title = 'font-display text-lg font-semibold tracking-tight'
const tint = ['bg-rotation-2/25', 'bg-rotation-3/25', 'bg-night/6']

export default function Work({ entry, marked }) {
  const { cls, sid } = entry
  const closed = cls.status === 'archived'
  const quizzes = cls.exams.filter((e) => e.published && !(e.publishAt > nowLocal()))
    .map((e) => ({ e, ...standing(e, e.work[sid], sid) })).sort((a, b) => a.group - b.group || a.e.start.localeCompare(b.e.start))
  const taught = diary(cls).filter((e) => e.published).map((e) => studentEntry(cls, e)).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
  const a = attendanceOf(cls, sid)
  const need = cls.rules.shortage
  const low = a.percent != null && a.percent < need
  const recent = cls.sessions.filter((s) => s.status !== 'cancelled' && s.marks[sid]).sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start)).slice(-20)

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="space-y-4">
        <section aria-label="Quizzes and exams">
          <h3 className={`mb-3 ${title}`}>Quizzes and exams</h3>
          {!quizzes.length && <p className="text-sm text-night/55">No quizzes or exams published.</p>}
          <ul className="space-y-3">
            {quizzes.map(({ e, label, act, group }) => {
              const at = new Date(e.start)
              const Row = closed ? 'div' : 'a'
              return (
                <li key={e.id}>
                  {/* a ticket: the date on the stub, the paper beside it */}
                  <Row {...(closed ? {} : { href: `/student/exams?item=${e.id}` })} className={`flex overflow-hidden rounded-2xl border border-night/8 bg-white ${closed ? '' : `hover:shadow-lg hover:shadow-night/8 ${ring}`}`}>
                    <span className={`grid w-20 shrink-0 content-center justify-items-center border-r-2 border-dashed border-night/12 py-4 leading-none ${tint[group]}`}>
                      <span className="font-display text-2xl font-bold tabular-nums">{at.getDate()}</span>
                      <span className="mt-1 text-xs text-night/60">{at.toLocaleDateString('en-GB', { month: 'short' })}</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-3 p-4">
                      <span className="min-w-0 flex-1 basis-40">
                        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">{e.title}{marked.includes(e.id) && <span className="rounded-full bg-rotation-2 px-2 py-0.5 text-[10px] font-bold text-night">New</span>}</span>
                        <span className="block text-xs text-night/55">Opens {niceWhen(e.start)}{e.duration ? `, ${e.duration} minutes` : ''}</span>
                        <span className="mt-1 inline-block rounded-full bg-night/6 px-2 py-0.5 text-[11px] font-semibold">{label}</span>
                      </span>
                      {!closed && <span className="flex items-center gap-1 text-sm font-medium">{act} <ArrowRight size={14} aria-hidden /></span>}
                    </span>
                  </Row>
                </li>
              )
            })}
          </ul>
        </section>

        <section aria-label="Lectures" className={panel}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className={title}>Lectures so far</h3>
            <p className="text-sm text-night/55">{taught.length} class diary {taught.length === 1 ? 'entry' : 'entries'}</p>
          </div>
          {!taught.length && <p className="mt-3 text-sm text-night/55">Nothing recorded yet.</p>}
          <ol className="mt-4">
            {taught.slice(0, 4).map((t) => (
              <li key={t.id} className="relative border-l-2 border-night/10 pb-4 pl-5 last:pb-0">
                <span aria-hidden className="absolute top-1 -left-[0.4375rem] size-3 rounded-full border-2 border-white bg-night" />
                <p className="text-xs text-night/50">{t.date && niceDate(t.date)}{t.type ? `, ${t.type}` : ''}</p>
                <p className="text-sm font-medium">{[...t.covered, ...t.partial, ...t.extra].join(', ') || t.summary || 'Lecture'}</p>
                {t.homework && <p className="text-xs text-night/60">Homework: {t.homework}</p>}
              </li>
            ))}
          </ol>
          {!closed && (
            <p className="mt-4 flex flex-wrap gap-2 border-t border-night/8 pt-4">
              {[[BookOpenText, 'What was taught', `/student/diary?class=${cls.id}`], [Video, 'Live classes', '/student/live-classes'], [CalendarDays, 'Timetable', '/student/timetable']].map(([Icon, name, href]) => <a key={name} href={href} className={`flex h-10 items-center gap-2 rounded-xl border border-night/10 px-3.5 text-sm font-medium hover:bg-night/5 ${ring}`}><Icon size={15} aria-hidden /> {name}</a>)}
            </p>
          )}
        </section>
      </div>

      <section aria-label="Attendance" className={`${panel} lg:sticky lg:top-24`}>
        <h3 className={title}>Attendance</h3>
        {a.percent == null ? <p className="mt-3 text-sm text-night/55">No attendance recorded yet.</p> : (
          <>
            {/* a half dial, with the line that has to be reached */}
            <div role="img" aria-label={`${a.percent}% attendance, ${need}% needed`} className="relative mx-auto mt-4 w-full max-w-60">
              <svg viewBox="0 0 120 68" fill="none" className="w-full">
                <path d="M10 60a50 50 0 0 1 100 0" stroke="currentColor" strokeWidth="10" className="text-night/8" />
                <path d="M10 60a50 50 0 0 1 100 0" stroke="currentColor" strokeWidth="10" pathLength="100" strokeDasharray={`${a.percent} 100`} className={low ? 'text-rotation-2' : 'text-mint-deep'} />
                <line x1="60" y1="2" x2="60" y2="18" stroke="currentColor" strokeWidth="2" transform={`rotate(${need * 1.8 - 90} 60 60)`} />
              </svg>
              <p className="absolute inset-x-0 bottom-0 text-center font-display text-3xl font-bold tabular-nums">{a.percent}%</p>
            </div>
            <p className="mt-2 text-center text-sm text-night/60">{a.attended} of {a.held} classes attended. {low ? `Below the ${need}% you need.` : `Above the ${need}% you need.`}</p>
            <h4 className="mt-5 mb-2 text-xs font-semibold text-night/55">Recent classes</h4>
            <ul className="flex flex-wrap gap-1">
              {recent.map((s) => { const here = presentMarks.includes(s.marks[sid]); const name = `${niceDate(s.date)}: ${here ? 'attended' : 'absent'}`; return <li key={s.id} title={name} className={`grid size-7 place-items-center rounded-lg text-[11px] font-bold ${here ? 'bg-mint/35' : 'bg-rotation-2/35'}`}><span aria-hidden>{here ? 'P' : 'A'}</span><span className="sr-only">{name}</span></li> })}
            </ul>
          </>
        )}
        {!closed && <p className="mt-4 text-sm"><a className={link} href="/student/attendance">Full attendance record</a></p>}
      </section>
    </div>
  )
}
