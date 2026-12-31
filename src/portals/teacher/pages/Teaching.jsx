/* Lesson plans and the teaching diary for one class at a time; Reports can also read across classes. */
import { useState } from 'react'
import { Tabs } from '../../../components/portal/ui'
import { Empty, Pick, link } from '../components/kit'
import Planner from '../components/teaching/Planner'
import Progress from '../components/teaching/Progress'
import Reports from '../components/teaching/Reports'
import { classOption } from '../lib/classes'
import { useData } from '../services/teacherApi'

const tabs = [['planner', 'Weekly Planner'], ['progress', 'Curriculum Progress'], ['reports', 'Reports']]

export default function Teaching() {
  const data = useData()
  const classes = data.classes.filter((c) => c.status !== 'archived')
  const [query] = useState(() => new URLSearchParams(window.location.search))
  const [tab, setTab] = useState(() => (tabs.some(([k]) => k === query.get('tab')) ? query.get('tab') : 'planner'))
  const [id, setId] = useState(() => query.get('class') ?? '')
  /* a session named in the address opens its form once */
  const [session, setSession] = useState(() => query.get('session') ?? '')
  const [diaryFirst, setDiaryFirst] = useState(() => query.get('tab') === 'diary') // links to one session's diary
  const [focus, setFocus] = useState('') // the date just planned, kept when the class changes
  const cls = classes.find((c) => c.id === id) ?? classes[0]
  if (!cls) return <Empty>Create a class first. <a className={link} href="/teacher/classes?new=1">Create a class</a></Empty>

  const go = (nextTab, nextId = cls.id, nextSession = '') => {
    setTab(nextTab); setId(nextId); setSession(nextSession); setDiaryFirst(false)
    window.history.replaceState(null, '', `/teacher/teaching?class=${nextId}&tab=${nextTab}`)
  }
  const shared = { cls, classes, open: (nextTab, sessionId) => go(nextTab, cls.id, sessionId), session, done: () => { setSession(''); setDiaryFirst(false) } }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-night/8 bg-white p-2 shadow-sm shadow-night/5 print:hidden [&>select]:!rounded-lg">
        <Tabs label="Lesson plans and diary" value={tab} onChange={(t) => go(t)} options={tabs} />
        {tab !== 'reports' && <Pick label="Class" value={cls.id} onChange={(v) => go(tab, v)} options={classes.map(classOption)} />}
      </div>
      {tab === 'planner' ? <Planner key={cls.id} {...shared} focus={focus} diaryFirst={diaryFirst} onPlanned={(classId, day) => { setFocus(day); if (classId !== cls.id) go('planner', classId) }} />
        : tab === 'progress' ? <Progress key={cls.id} {...shared} />
            : <Reports {...shared} />}
    </div>
  )
}
