/* One extra or changed lecture, practical, tutorial or seminar. The fixed weekly times are set in
   weeklyTimetable.jsx; this form is for anything outside them. */
import { classOption, classTitle } from '../lib/classes'
import { conflicts, niceDate } from '../lib/grades'
import { toast } from '../services/notify'
import { uid, updateClass, useData } from '../services/teacherApi'
import { FormDrawer } from './kit'

export const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const types = ['Lecture', 'Practical', 'Tutorial', 'Seminar']
export const deliveries = ['In-person', 'Online', 'Hybrid']
const list = (items) => items.map((v) => [v, v])

const iso = (d) => d.toLocaleDateString('en-CA')
export const shift = (date, n) => { const d = new Date(`${date}T12:00`); d.setDate(d.getDate() + n); return iso(d) }
export const weekday = (date) => new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' })
export const sessionName = (s) => s.title || s.type

export default function SessionForm({ classes, session, initial = {}, onClose, onSaved, wrap }) {
  const data = useData()
  const editing = Boolean(session)
  const online = (v) => v.delivery !== 'In-person'
  const fields = [
    ...(editing ? [] : [{ name: 'classId', label: 'Academic class and subject', type: 'select', options: classes.map(classOption), hint: 'The subject comes from the class.' }]),
    { name: 'type', label: 'Session type', type: 'select', options: list(types) },
    { name: 'title', label: 'Topic (optional)' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'start', label: 'Start time', type: 'time', required: true },
    { name: 'end', label: 'End time', type: 'time', required: true, check: (v, all) => v && v <= all.start && 'The end must be after the start.' },
    { name: 'delivery', label: 'Delivery mode', type: 'select', options: list(deliveries) },
    { name: 'room', label: 'Classroom, lecture hall or laboratory', required: true, show: (v) => v.delivery !== 'Online' },
    { name: 'link', label: 'Online meeting link', type: 'url', required: true, show: online },
    ...(editing ? [
      ...(session.seriesId && !session.slotKey ? [{ name: 'scope', label: 'Apply to', type: 'select', options: [['one', 'This session only'], ['series', 'This and all later sessions in the series']] }] : []),
      { name: 'substitute', label: 'Substitute teacher' },
      { name: 'recording', label: 'Recording link', type: 'url', show: online },
    ] : []),
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ]

  const submit = ({ classId, scope, ...v }) => {
    const cls = editing ? session.cls : classes.find((c) => c.id === classId)
    let made = []
    if (editing) {
      const series = scope === 'series'
      const moved = Math.round((new Date(`${v.date}T12:00`) - new Date(`${session.date}T12:00`)) / 86400000)
      updateClass(cls.id, (c) => {
        for (const s of c.sessions) {
          if (s.id !== session.id && !(series && s.seriesId === session.seriesId && s.date > session.date)) continue
          const before = s.movedFrom ?? { date: s.date, start: s.start }
          Object.assign(s, v, { edited: true, date: s.id === session.id ? v.date : shift(s.date, moved), status: 'scheduled' })
          /* remembered so students can be told the lesson was rescheduled */
          if (s.date === before.date && s.start === before.start) delete s.movedFrom
          else s.movedFrom = before
          made.push({ ...s })
        }
      }, `Updated ${sessionName(v)} on ${niceDate(v.date)}`)
    } else {
      made = [{ ...v, id: uid(), seriesId: '', recording: '', substitute: '', status: 'scheduled', marks: {} }]
      updateClass(cls.id, (c) => { c.sessions.push(...structuredClone(made)) }, `Scheduled ${sessionName(v)} for ${classTitle(cls)}`)
    }
    const after = data.classes.map((c) => (c.id === cls.id ? { ...c, sessions: [...c.sessions.filter((s) => !made.some((m) => m.id === s.id)), ...made] } : c))
    const clash = conflicts(after)
    if (made.some((m) => clash.has(m.id))) toast('Check the timetable: this overlaps another of your sessions.', 'bad')
    onSaved?.(made[0])
  }

  return (
    <FormDrawer wrap={wrap} title={editing ? 'Edit or reschedule session' : 'Add an extra session'} submit={editing ? 'Save' : 'Schedule'} fields={fields} onClose={onClose} onSubmit={submit}
      initial={editing ? { scope: 'one', ...session } : { classId: classes[0]?.id, type: 'Lecture', delivery: 'In-person', ...initial }} />
  )
}
