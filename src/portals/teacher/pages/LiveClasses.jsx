/* Schedule and run online classes. The class is chosen first; forms open in the page. */
import { Plus, Video } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs, ring, tones } from '../../../components/portal/ui'
import { isComing, liveSessions } from '../../../live/model'
import Panel from '../components/content/Panel'
import { Bar, Chip, Empty, FormDrawer, Pick, link, note } from '../components/kit'
import { classOption, classTitle } from '../lib/classes'
import { active, conflicts, niceDate, today } from '../lib/grades'
import { confirm, toast } from '../services/notify'
import { uid, updateClass, useData } from '../services/teacherApi'

const tone = { 'Live now': 'good', Upcoming: 'warn', Ended: 'plain', Cancelled: 'bad' }

export default function LiveClasses() {
  const data = useData()
  const classes = data.classes.filter((c) => c.status !== 'archived')
  const [tab, setTab] = useState('coming')
  const [picked, setPicked] = useState('')
  const [count, setCount] = useState(10)
  const [form, setForm] = useState(null) // {classId, session?}

  const all = liveSessions(classes).filter((s) => !picked || s.cls.id === picked)
  const coming = all.filter(isComing)
  const past = all.filter((s) => !isComing(s)).reverse()
  const list = tab === 'coming' ? coming : past
  const cls = classes.find((c) => c.id === form?.classId)
  /* most teachers reuse one meeting room per class */
  const lastLink = (c) => [...c.sessions].reverse().find((s) => s.link)?.link ?? ''

  const save = (v) => {
    const { session } = form
    const id = session?.id ?? uid()
    updateClass(cls.id, (c) => {
      if (session) Object.assign(c.sessions.find((s) => s.id === id), v, { edited: true, status: 'scheduled' })
      else c.sessions.push({ ...v, id, seriesId: '', type: 'Lecture', delivery: 'Online', room: '', recording: '', substitute: '', status: 'scheduled', marks: {} })
    }, `${session ? 'Updated' : 'Scheduled'} live class "${v.title}" for ${classTitle(cls)}`)
    const after = classes.map((c) => (c.id === cls.id ? { ...c, sessions: [...c.sessions.filter((s) => s.id !== id), { ...session, ...v, id, status: 'scheduled' }] } : c))
    if (conflicts(after).has(id)) toast('Check the timetable: this overlaps another of your sessions.', 'bad')
    if (!session) setTab('coming')
  }
  const toggleCancel = async (s) => {
    const off = s.status === 'cancelled'
    if (!off && !(await confirm(`Cancel ${s.title || s.type}?`, `${niceDate(s.date)} at ${s.start}. Students will see it as cancelled, and you can restore it.`, 'Cancel class'))) return
    updateClass(s.cls.id, (c) => { const x = c.sessions.find((y) => y.id === s.id); x.status = off ? 'scheduled' : 'cancelled'; x.edited = true }, off ? 'Live class restored' : 'Live class cancelled')
  }
  const copy = (url) => navigator.clipboard.writeText(url).then(() => toast('Meeting link copied'), () => toast('Could not copy the link', 'bad'))

  if (!classes.length) return <Empty>Create a class first, in <a className={link} href="/teacher/class-management">Class management</a>.</Empty>

  return (
    <div className="space-y-4">
      {!form && (
        <Card>
          <h2 className="font-display text-lg font-semibold tracking-tight">Schedule a live class</h2>
          <p className={note}>Choose the class you want to teach.</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {classes.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setForm({ classId: c.id })} className={`flex h-full w-full items-start gap-3 rounded-3xl p-4 text-left ${tones[c.tone]} ${ring}`}>
                  <Plus size={18} aria-hidden className="mt-0.5 shrink-0" />
                  <span><span className="block font-semibold">{classTitle(c)}</span><span className="text-sm text-night/60">{c.code}, {active(c).length} students</span></span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {cls && (
        <FormDrawer wrap={Panel} key={form.session?.id ?? cls.id} title={`${form.session ? 'Edit live class' : 'New live class'}: ${classTitle(cls)}`} submit={form.session ? 'Save' : 'Schedule class'} onClose={() => setForm(null)} onSubmit={save}
          initial={form.session ?? { date: today(), link: lastLink(cls) }}
          fields={[
            { name: 'title', label: 'Topic', required: true },
            { name: 'date', label: 'Date', type: 'date', required: true, check: (v) => !form.session && v < today() && 'Choose today or a later date.' },
            { name: 'start', label: 'Start time', type: 'time', required: true },
            { name: 'end', label: 'End time', type: 'time', required: true, check: (v, a) => v && v <= a.start && 'The end must be after the start.' },
            { name: 'link', label: 'Meeting link', type: 'url', required: true, hint: 'Paste your Google Meet, Zoom or Teams link.' },
            { name: 'notes', label: 'What the class covers (students see this)', type: 'textarea' },
            ...(form.session ? [{ name: 'recording', label: 'Recording link', type: 'url' }] : []),
          ]} />
      )}
      {cls?.status === 'draft' && <p className={note}>This class is still a draft, so students will not see its live classes until you publish it.</p>}

      <Bar>
        <div className="mr-auto"><Tabs label="Which live classes" value={tab} onChange={(t) => { setTab(t); setCount(10) }} options={[['coming', `Upcoming (${coming.length})`], ['past', `Past (${past.length})`]]} /></div>
        <Pick label="Class" value={picked} onChange={setPicked} options={[['', 'All classes'], ...classes.map(classOption)]} />
      </Bar>
      {!list.length ? <Empty>{tab === 'coming' ? 'No live classes scheduled. Choose a class above to schedule one.' : 'No past live classes.'}</Empty> : (
        <ul className="space-y-3">
          {list.slice(0, count).map((s) => (
            <li key={s.cls.id + s.id}>
              <Card className="flex flex-wrap items-center gap-x-4 gap-y-3 !py-4">
                <div className="mr-auto min-w-0">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{s.title || s.type}</span><Chip tone={tone[s.state]}>{s.state}</Chip></p>
                  <p className={note}>{classTitle(s.cls)}</p>
                  <p className="text-sm">{niceDate(s.date)}, {s.start} to {s.end}</p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {isComing(s) && s.status !== 'cancelled' && s.link && <>
                    <a href={s.link} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-2 rounded-full bg-night px-4 py-2 text-sm font-medium text-ink ${ring}`}><Video size={15} aria-hidden /> Start class</a>
                    <button type="button" className={link} onClick={() => copy(s.link)}>Copy link</button>
                  </>}
                  {s.recording && <a className={link} href={s.recording} target="_blank" rel="noreferrer">Recording</a>}
                  {s.status !== 'cancelled' && s.date <= today() && <a className={link} href={`/teacher/class?id=${s.cls.id}&tab=attendance&session=${s.id}`}>Attendance</a>}
                  <button type="button" className={link} onClick={() => setForm({ classId: s.cls.id, session: s })}>{isComing(s) ? 'Edit' : 'Edit or add recording'}</button>
                  {isComing(s) && <button type="button" className={link} onClick={() => toggleCancel(s)}>{s.status === 'cancelled' ? 'Restore' : 'Cancel'}</button>}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {list.length > count && <Button variant="light" onClick={() => setCount(count + 10)}>Show more</Button>}
    </div>
  )
}
