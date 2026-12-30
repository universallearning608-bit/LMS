import { ArrowLeft, Users } from 'lucide-react'
import { useState } from 'react'
import { Button, Tabs, ring } from '../../../components/portal/ui'
import { Chip, Empty, note } from '../components/kit'
import { classTitle } from '../lib/classes'
import { active } from '../lib/grades'
import { updateClass, useData } from '../services/teacherApi'
import { tenant } from '../services/tenant'
import Timetable from './Timetable'
import Announcements from './class/Announcements'
import Assignments from './class/Assignments'
import Attendance from './class/Attendance'
import Content from './class/Content'
import Curriculum from './class/Curriculum'
import Discussion from './class/Discussion'
import Exams from './class/Exams'
import Overview from './class/Overview'
import Performance from './class/Performance'
import Settings from './class/Settings'

const tabs = [
  ['overview', 'Overview', Overview], ['curriculum', 'Curriculum', Curriculum], ['timetable', 'Timetable', Timetable], ['materials', 'Course materials', Content], ['assignments', 'Assignments', Assignments],
  ['assessments', 'Quizzes and exams', Exams], ['attendance', 'Attendance', Attendance], ['announcements', 'Announcements', Announcements],
  ['forum', 'Discussion forum', Discussion], ['performance', 'Grades and performance', Performance], ['settings', 'Class settings', Settings],
]

export default function ClassSpace() {
  const data = useData()
  const query = new URLSearchParams(window.location.search)
  const cls = data.classes.find((c) => c.id === query.get('id'))
  const [tab, setTab] = useState(() => (tabs.some(([k]) => k === query.get('tab')) ? query.get('tab') : 'overview'))
  /* students are managed in Student management; old links land there */
  if (cls && query.get('tab') === 'students') window.location.replace(`/teacher/students?class=${cls.id}`)
  if (!cls) return <Empty>This class is not one of yours, or is no longer here. <a href="/teacher/classes" className="underline">Go to your classes</a>.</Empty>

  const open = (key) => {
    setTab(key)
    window.history.replaceState(null, '', `/teacher/class?id=${cls.id}&tab=${key}`)
  }
  const Page = tabs.find(([k]) => k === tab)[2]

  return (
    <>
      <a href="/teacher/classes" className={`inline-flex items-center gap-1.5 text-sm text-night/55 hover:text-night print:hidden ${ring}`}><ArrowLeft size={15} aria-hidden /> My classes</a>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{classTitle(cls)}</h2>
          <p className={note}>{cls.code}, {active(cls).length} enrolled students</p>
          <p className="mt-1 text-xs text-night/45">{[tenant.name, cls.campus, cls.department, cls.programme, cls.academicYear, cls.year, `Semester ${cls.semester}`, `Section ${cls.section}`].filter(Boolean).join(' › ')}</p>
        </div>
        <span className="flex flex-wrap items-center gap-2">
        <a href={`/teacher/students?class=${cls.id}`} className={`inline-flex items-center gap-1.5 rounded-full border border-night/12 bg-white px-4 py-2 text-sm font-medium hover:border-night/35 print:hidden ${ring}`}><Users size={15} aria-hidden /> Manage students</a>
        {cls.status === 'draft' ? <Button onClick={() => updateClass(cls.id, (c) => { c.status = 'published' }, 'Class published')}>Publish class</Button> : <Chip tone={cls.status === 'published' ? 'good' : 'plain'}>{cls.status === 'published' ? 'Published' : 'Archived'}</Chip>}
        </span>
      </div>
      <div className="my-4 print:hidden"><Tabs label="Class sections" value={tab} onChange={open} options={tabs.map(([k, t]) => [k, t])} /></div>
      <Page key={`${cls.id}-${tab}`} cls={cls} open={open} />
    </>
  )
}
