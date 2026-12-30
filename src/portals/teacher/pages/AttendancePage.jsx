/* Start by choosing the class; records and reports can also be read across all classes. */
import { ArrowLeft, Users } from 'lucide-react'
import { useState } from 'react'
import { Tabs, ring } from '../../../components/portal/ui'
import Records from '../components/attendance/Records'
import Reports from '../components/attendance/Reports'
import Take from '../components/attendance/Take'
import { isMarked } from '../components/attendance/model'
import { Chip, Empty, link, note } from '../components/kit'
import { classTitle } from '../lib/classes'
import { active, today } from '../lib/grades'
import { useData } from '../services/teacherApi'

export default function AttendancePage() {
  const classes = useData().classes.filter((c) => c.status !== 'archived')
  const [tab, setTab] = useState('take')
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const cls = classes.find((c) => c.id === id)
  if (!classes.length) return <Empty>Create a class first. <a className={link} href="/teacher/classes?new=1">Create a class</a></Empty>
  return (
    <div className="space-y-3">
      <Tabs label="Attendance" value={tab} onChange={setTab} options={[['take', 'Take attendance'], ['records', 'Records'], ['reports', 'Reports']]} />
      {tab === 'records' ? <Records classes={classes} /> : tab === 'reports' ? <Reports classes={classes} /> : cls ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setId('')} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Change class</button>
            <h2 className="font-display text-lg font-semibold">{classTitle(cls)}</h2>
          </div>
          <Take key={cls.id} cls={cls} />
        </>
      ) : (
        <>
          <p className={note}>Choose the class you are taking attendance for.</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((c) => {
              const todays = c.sessions.filter((s) => s.date === today() && s.status !== 'cancelled')
              const left = todays.filter((s) => !isMarked(s)).length
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setId(c.id)} className={`h-full w-full rounded-3xl border border-night/8 bg-white p-5 text-left hover:border-night/40 ${ring}`}>
                    <span className="block font-semibold">{classTitle(c)}</span>
                    <span className={`mt-1 flex items-center gap-1.5 ${note}`}><Users size={14} aria-hidden /> {active(c).length} students</span>
                    <span className="mt-2 inline-block"><Chip tone={left ? 'warn' : todays.length ? 'good' : 'plain'}>{left ? `${left} to mark today` : todays.length ? 'Today marked' : 'No session today'}</Chip></span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
