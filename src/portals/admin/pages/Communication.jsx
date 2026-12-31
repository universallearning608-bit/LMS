import { Megaphone, Paperclip, Pencil, Plus, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs } from '../../../components/portal/ui'
import { Chip, Empty, FormDrawer, Search } from '../../teacher/components/kit'
import { niceWhen, nowLocal, today } from '../../teacher/lib/grades'
import { confirm } from '../../teacher/services/notify'
import { uid } from '../../teacher/services/teacherApi'
import { DataTable, Exports, options, Spacer, Status, Toolbar, unique } from '../components/kit'
import { act, update, useActivity, useAdmin, useCan, useInstitution } from '../services/store'

const AUDIENCE = { institution: 'Entire institution', educators: 'Educators', students: 'Students', departments: 'Specific departments', programmes: 'Specific programmes', years: 'Specific academic years' }
const audienceText = (a) => (a.targets.length ? a.targets.join(', ') : AUDIENCE[a.audience])
const stateOf = (a) => (a.status === 'draft' ? 'draft' : a.publishAt > nowLocal() ? 'scheduled' : a.expiry && a.expiry < today() ? 'expired' : 'published')

function useReach() {
  const { educators, students } = useInstitution()
  const staffed = educators.filter((e) => e.status !== 'inactive')
  return (audience, targets) => {
    const by = (key) => students.filter((x) => targets.includes(x[key])).length
    if (audience === 'institution') return staffed.length + students.length
    if (audience === 'educators') return staffed.length
    if (audience === 'students') return students.length
    if (audience === 'departments') return staffed.filter((e) => targets.includes(e.department)).length + by('department')
    return by(audience === 'programmes' ? 'programme' : 'academicYear')
  }
}

export function Announcements() {
  const s = useAdmin()
  const can = useCan('announcements')
  const reach = useReach()
  const [tab, setTab] = useState('all')
  const [form, setForm] = useState(null)
  const rows = s.announcements.filter((a) => tab === 'all' || stateOf(a) === tab)
  const groups = [['departments', s.departments.map((d) => d.name)], ['programmes', s.programmes.map((p) => p.name)], ['years', s.years.map((y) => y.name)]]
  const fields = [
    { name: 'title', label: 'Title', required: true, check: (v) => (v.length > 120 ? 'Keep it under 120 characters.' : '') },
    { name: 'body', label: 'Description', type: 'textarea', required: true },
    { name: 'priority', label: 'Priority', type: 'select', options: options(['Normal', 'Important', 'Urgent']) },
    { name: 'audience', label: 'Audience', type: 'select', options: Object.entries(AUDIENCE) },
    ...groups.map(([key, list]) => ({ name: key, label: `Choose ${key === 'years' ? 'academic years' : key}`, type: 'multi', options: list.map((x) => [x, x]), show: (v) => v.audience === key, check: (v) => (v.length ? '' : 'Choose at least one.') })),
    { name: 'attach', label: 'Attachments', type: 'files', hint: 'Only file names are kept in this prototype.' },
    { name: 'publishAt', label: 'Publish at (leave empty for now)', type: 'datetime-local' },
    { name: 'expiry', label: 'Expiry date', type: 'date', check: (v, all) => (v && v < (all.publishAt || today()).slice(0, 10) ? 'Must be on or after publication.' : '') },
    { name: 'status', label: 'Save as', type: 'select', options: [['published', 'Published'], ['draft', 'Draft']] },
  ]
  const save = ({ departments, programmes, years, attach, ...v }) => {
    const targets = { departments, programmes, years }[v.audience] || []
    const record = { ...v, targets, publishAt: v.publishAt || nowLocal(), files: attach.length ? attach.map((f) => f.name) : form.files ?? [] }
    const word = v.status === 'draft' ? 'Saved announcement draft' : record.publishAt > nowLocal() ? 'Scheduled announcement' : 'Published announcement'
    act(word, v.title, 'Announcement', (d) => {
      if (form.id) Object.assign(d.announcements.find((a) => a.id === form.id), record)
      else d.announcements.unshift({ id: uid(), ...record })
    })
  }
  const remove = async (a) => {
    if (await confirm(`Delete “${a.title}”?`, 'This cannot be undone.', 'Delete')) act('Deleted announcement', a.title, 'Announcement', (d) => { d.announcements = d.announcements.filter((x) => x.id !== a.id) })
  }
  const initial = form?.id ? { ...form, departments: [], programmes: [], years: [], [form.audience]: form.targets } : form
  return (
    <>
      <Toolbar>
        <Tabs label="Announcement status" value={tab} onChange={setTab} options={[['all', 'All'], ['published', 'Published'], ['scheduled', 'Scheduled'], ['draft', 'Drafts'], ['expired', 'Expired']]} />
        <Spacer /><Button disabled={!can} onClick={() => setForm({})}><Plus size={15} aria-hidden />New announcement</Button>
      </Toolbar>
      <p className="text-sm text-night/55">Announcements are stored in this prototype only. They are not delivered to the educator or student portals.</p>
      {!rows.length && <Empty>No announcements here.</Empty>}
      {rows.map((a) => (
        <Card key={a.id} className={a.priority === 'Urgent' ? '!border-danger' : ''}>
          <div className="flex flex-wrap items-center gap-2"><Megaphone size={16} aria-hidden /><h2 className="font-display font-semibold">{a.title}</h2>{a.priority !== 'Normal' && <Chip tone={a.priority === 'Urgent' ? 'bad' : 'warn'}>{a.priority}</Chip>}<Status value={stateOf(a)} /></div>
          <p className="mt-2 text-sm whitespace-pre-line">{a.body}</p>
          <p className="mt-2 text-xs text-night/50">To {audienceText(a)} ({reach(a.audience, a.targets)} people) · {niceWhen(a.publishAt)}{a.expiry && ` · expires ${a.expiry}`}</p>
          {a.files.length > 0 && <p className="mt-1 flex items-center gap-1.5 text-xs text-night/60"><Paperclip size={12} aria-hidden />{a.files.join(', ')}</p>}
          <div className="mt-3 flex gap-2">
            <Button variant="light" disabled={!can} onClick={() => setForm(a)}><Pencil size={14} aria-hidden />Edit</Button>
            {a.status === 'draft' && <Button variant="light" disabled={!can} onClick={() => act('Published announcement', a.title, 'Announcement', (d) => { Object.assign(d.announcements.find((x) => x.id === a.id), { status: 'published', publishAt: nowLocal() }) })}><Send size={14} aria-hidden />Publish</Button>}
            <Button variant="light" disabled={!can} onClick={() => remove(a)}><Trash2 size={14} aria-hidden />Delete</Button>
          </div>
        </Card>
      ))}
      {form && <FormDrawer title={form.id ? 'Edit announcement' : 'New announcement'} fields={fields} initial={initial} onSubmit={save} onClose={() => setForm(null)} />}
    </>
  )
}

/* things that need the administrator, worked out from current records, plus reminders they recorded */
export function Notifications() {
  const s = useAdmin()
  const { classes, educators, toEvaluate, duplicates } = useInstitution()
  const [tab, setTab] = useState('open')
  const read = s.overrides.read ?? {}
  const open = classes.filter((c) => c.status === 'published')
  const items = [
    ...open.filter((c) => c.missingAttendance.length).map((c) => [`att-${c.id}`, 'Attendance not submitted', `${c.title}: ${c.missingAttendance.length} session${c.missingAttendance.length > 1 ? 's' : ''}`, '/admin/attendance?tab=missing']),
    ...classes.filter((c) => !c.educator && c.status !== 'archived').map((c) => [`edu-${c.id}`, 'Class without an educator', c.title, `/admin/classes?id=${c.id}`]),
    ...open.filter((c) => c.curriculumStatus !== 'Published').map((c) => [`cur-${c.id}`, 'Curriculum not published', c.title, `/admin/curriculum?id=${c.id}`]),
    ...educators.filter((e) => e.status === 'invited').map((e) => [`inv-${e.id}`, 'Invitation not yet accepted', e.name, `/admin/educators?id=${e.id}`]),
    ...toEvaluate.map((x) => [`ev-${x.cls.id}`, 'Evaluations pending', `${x.cls.title}: ${x.count}`, '/admin/assessments?tab=Completed']),
    ...duplicates.map(([a]) => [`dup-${a.key}`, 'Possible duplicate student', a.name, '/admin/students']),
  ]
  const rows = items.filter(([key]) => tab === 'all' || !read[key])
  const mark = (keys) => update((d) => { d.overrides.read = { ...d.overrides.read, ...Object.fromEntries(keys.map((k) => [k, true])) } })
  return (
    <>
      <Toolbar><Tabs label="Notifications" value={tab} onChange={setTab} options={[['open', 'Unread'], ['all', 'All'], ['sent', 'Reminders recorded']]} /><Spacer /><Button variant="light" disabled={!items.some(([k]) => !read[k])} onClick={() => mark(items.map((x) => x[0]))}>Mark all read</Button></Toolbar>
      {tab === 'sent' ? <DataTable rows={s.notifications} empty="No reminders yet. Record one from Attendance monitoring." columns={[['When', (n) => niceWhen(n.at), (n) => n.at], ['Reminder', (n) => n.title], ['To', (n) => n.to], ['About', (n) => n.about]]} />
        : rows.length ? <Card className="!p-0"><ul className="divide-y divide-night/8">{rows.map(([key, title, detail, href]) => (
          <li key={key} className="flex items-center gap-3 px-5 py-3 text-sm">
            <span className={`size-2 shrink-0 rounded-full ${read[key] ? 'bg-night/15' : 'bg-rotation-3'}`} />
            <a href={href} onClick={() => mark([key])} className="grow hover:underline"><b className="font-medium">{title}</b><span className="block text-night/55">{detail}</span></a>
            {!read[key] && <Button variant="light" onClick={() => mark([key])}>Mark read</Button>}
          </li>
        ))}</ul></Card> : <Empty>You are all caught up.</Empty>}
    </>
  )
}

export function History() {
  const s = useAdmin()
  const reach = useReach()
  const activity = useActivity()
  const [find, setFind] = useState('')
  const [type, setType] = useState('')
  const sent = [
    ...s.announcements.filter((a) => a.status === 'published' && a.publishAt <= nowLocal()).map((a) => ({ id: a.id, at: a.publishAt, type: 'Announcement', subject: a.title, to: audienceText(a), count: reach(a.audience, a.targets) })),
    ...s.notifications.map((n) => ({ id: n.id, at: n.at, type: 'Reminder', subject: `${n.title}: ${n.about}`, to: n.to, count: 1 })),
    ...activity.filter((a) => /invitation|password reset|Added educator|Imported educators/i.test(a.action)).map((a) => ({ id: a.id, at: a.at, type: 'Account', subject: a.action, to: a.entity, count: null })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at))
  const rows = sent.filter((r) => (!type || r.type === type) && `${r.subject} ${r.to}`.toLowerCase().includes(find.trim().toLowerCase()))
  return (
    <>
      <Toolbar>
        <Search value={find} onChange={setFind} label="Search messages" />
        <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)} className="h-11 rounded-2xl border border-night/12 bg-white px-4 text-sm"><option value="">All types</option>{unique(sent.map((x) => x.type)).map((t) => <option key={t}>{t}</option>)}</select>
        <Spacer /><Exports name="communication history" head={['Date', 'Type', 'Subject', 'Recipient']} rows={rows.map((r) => [r.at, r.type, r.subject, r.to])} />
      </Toolbar>
      <p className="text-sm text-night/55">A record of what this prototype has logged. No email or message leaves the browser.</p>
      <DataTable rows={rows} columns={[['Date', (r) => <span className="whitespace-nowrap">{niceWhen(r.at)}</span>, (r) => r.at], ['Type', (r) => <Chip>{r.type}</Chip>, (r) => r.type], ['Subject', (r) => r.subject], ['To', (r) => r.to], ['Reach', (r) => r.count ?? '-']]} />
    </>
  )
}
