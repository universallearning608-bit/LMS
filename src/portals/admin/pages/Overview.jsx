import { ChevronRight } from 'lucide-react'
import Banner from '../../../components/portal/Banner'
import { ring } from '../../../components/portal/ui'
import { Empty, Stats } from '../../teacher/components/kit'
import { average, niceWhen, today } from '../../teacher/lib/grades'
import { Panel, pct } from '../components/kit'
import { Columns, Donut, Trend } from '../components/lazyCharts'
import { attendanceTrend, groupCount, useActivity, useAdmin, useInstitution } from '../services/store'

export default function Overview() {
  const s = useAdmin()
  const { classes, students, educators, exams, toEvaluate, live } = useInstitution()
  const attendancePct = average(students.map((x) => x.attendancePct))
  const performance = average(students.map((x) => x.performance))
  const recent = new Date(Date.now() - 30 * 86400000).toLocaleDateString('en-CA')
  const upcoming = exams.filter((e) => e.status === 'Upcoming')
  const waiting = toEvaluate.reduce((n, x) => n + x.count, 0)
  const open = classes.filter((c) => c.status === 'published' || c.status === 'draft')
  const pending = [
    ['Newly added educators', educators.filter((e) => e.joined >= recent || e.status === 'invited').length, '/admin/educators'],
    ['Classes without enrolled students', open.filter((c) => !c.enrolled).length, '/admin/classes?flag=empty'],
    ['Classes without published curriculum', open.filter((c) => c.curriculumStatus !== 'Published').length, '/admin/curriculum?status=incomplete'],
    ['Classes with attendance not submitted', classes.filter((c) => c.missingAttendance.length).length, '/admin/attendance?tab=missing'],
    ['Upcoming examinations', upcoming.length, '/admin/assessments'],
    ['Submissions waiting for evaluation', waiting, '/admin/assessments?tab=pending'],
  ]
  const next = [...upcoming].sort((a, b) => a.start.localeCompare(b.start))[0]
  const activity = useActivity().slice(0, 8)
  const enrolment = [...s.history.enrolment, ['Dec', students.length]].map(([name, value]) => ({ name, value }))
  const term = [...s.history.performance, ['2026 odd', performance]].map(([name, value]) => ({ name, value }))
  const trend = attendanceTrend(classes)

  return (
    <>
      <Banner label="Today" eyebrow={new Date(`${today()}T12:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} title={next ? `Next examination: ${next.title}` : 'No examinations scheduled'} detail={next ? `${next.cls.title}, ${niceWhen(next.start)}` : s.profile.name} figures={[['Classes running', live.length], ['To be evaluated', waiting]]} />
      <Stats items={[['Total students', students.length], ['Total educators', educators.length], ['Active classes', live.length], ['Departments', s.departments.filter((d) => d.status === 'active').length], ['Average attendance', pct(attendancePct)], ['Academic performance', pct(performance)]]} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Pending actions">
          <ul className="divide-y divide-night/8">
            {pending.map(([text, count, href]) => <li key={text}><a href={href} className={`flex items-center gap-3 py-3 text-sm ${ring}`}><span className={`grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-xs font-semibold tabular-nums ${count ? 'bg-warning/25' : 'bg-night/6'}`}>{count}</span><span className="grow">{text}</span><ChevronRight size={15} aria-hidden className="text-night/35" /></a></li>)}
          </ul>
        </Panel>
        <Panel title="Recent activity" href="/admin/logs" link="Full log" className="lg:col-span-2">
          {activity.length ? <ol className="ml-1 border-l border-night/12">
            {activity.map((a) => <li key={a.id} className="relative pb-3 pl-4 text-sm last:pb-0"><span className="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-rotation-3 ring-4 ring-white" /><p><span className="font-medium">{a.action}</span>: {a.entity}</p><p className="text-xs text-night/50">{a.user}, {niceWhen(a.at)}</p></li>)}
          </ol> : <Empty>No activity yet.</Empty>}
        </Panel>
      </div>
      <h2 className="pt-2 font-display text-lg font-semibold">Academic overview</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Student enrolment"><Trend data={enrolment} /><p className="text-xs text-night/45">Earlier months are sample history.</p></Panel>
        <Panel title="Students by department"><Donut data={groupCount(students, 'department')} /></Panel>
        <Panel title="Attendance trend"><Trend data={trend} unit="%" max={100} /></Panel>
        <Panel title="Academic performance by semester"><Columns data={term} unit="%" max={100} /><p className="text-xs text-night/45">Earlier semesters are sample history.</p></Panel>
        <Panel title="Classes by status" className="lg:col-span-2"><Donut height={180} data={['published', 'draft', 'completed', 'archived'].map((k) => ({ name: k === 'published' ? 'Active' : k[0].toUpperCase() + k.slice(1), value: classes.filter((c) => c.status === k).length }))} /></Panel>
      </div>
    </>
  )
}
