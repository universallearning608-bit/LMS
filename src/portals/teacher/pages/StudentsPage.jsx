/* Students: their accounts, and which classes they are in. Classes themselves are made in Class management. */
import { Plus, Upload } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs, ring, tones } from '../../../components/portal/ui'
import Panel from '../components/content/Panel'
import { Bar, Chip, Empty, FormDrawer, Pick, Search, Stats, Table, link, note } from '../components/kit'
import ActionMenu from '../components/management/ActionMenu'
import StudentProfile from '../components/management/StudentProfile'
import { classOption, classTitle } from '../lib/classes'
import { pendingInvite, seatsLeft } from '../lib/enrolment'
import { active, attendance, average, niceWhen, riskReasons, total } from '../lib/grades'
import { csv, download, xlsx } from '../lib/office'
import { sendInvites } from '../services/demo'
import { accountKey } from '../services/directory'
import { confirm, toast } from '../services/notify'
import { ACCOUNT, accountStatus, accountsOf, decideRequest, enrol, fileStudents, saveProfile, setAccountStatus } from '../services/students'
import { updateClass, useData } from '../services/teacherApi'
import Students, { Import, studentFields } from './class/Students'

const inviteTone = { Sent: 'good', Pending: 'warn', Failed: 'bad', 'Not sent': 'plain' }
const requestsOf = (classes) => classes.filter((c) => c.status !== 'archived').flatMap((c) => (c.requests ?? []).filter((r) => r.status === 'pending').map((r) => ({ c, r })))

export default function StudentsPage() {
  const data = useData()
  const [query] = useState(() => new URLSearchParams(window.location.search))
  const [classId, setClassId] = useState(() => query.get('class') ?? '')
  const [view, setView] = useState(() => (query.get('class') ? 'class' : ['class', 'requests', 'invitations'].includes(query.get('view')) ? query.get('view') : 'all'))
  const choose = (id) => { setClassId(id); window.history.replaceState(null, '', id ? `/teacher/students?class=${id}` : '/teacher/students?view=class') }
  const show = (v) => { setView(v); setClassId(''); window.history.replaceState(null, '', v === 'all' ? '/teacher/students' : `/teacher/students?view=${v}`) }
  const cls = data.classes.find((c) => c.id === classId)
  const statuses = [...accountsOf(data).values()].map((a) => accountStatus(data, a))
  const count = (k) => statuses.filter((s) => s === k).length
  const requests = requestsOf(data.classes)

  return (
    <>
      <Stats items={[['Students', statuses.length], ['Active', count('active')], ['Pending', count('pending')], ['Suspended', count('suspended')], ['Inactive', count('inactive')]]} />
      <div className="my-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto max-w-full min-w-0"><Tabs label="View" value={view} onChange={show} options={[['all', 'Directory'], ['class', 'Class enrolments'], ['requests', `Requests (${requests.length})`], ['invitations', 'Invitations']]} /></div>
        {view === 'class' && cls && <Pick label="Class" value={cls.id} onChange={choose} options={[...data.classes.map((c) => [c.id, `${classTitle(c)}${c.status === 'archived' ? ' (archived)' : ''}`]), ['', 'Choose another class']]} />}
      </div>
      {view === 'all' ? <Directory />
        : view === 'requests' ? <Requests rows={requests} />
        : view === 'invitations' ? <Invitations />
        : cls ? <Students key={cls.id} cls={cls} />
        : <ClassPicker classes={data.classes} choose={choose} />}
    </>
  )
}

function ClassPicker({ classes, choose }) {
  if (!classes.length) return <Empty>Create a class first, in <a className={link} href="/teacher/class-management">Class management</a>.</Empty>
  const open = classes.filter((c) => c.status !== 'archived')
  const past = classes.filter((c) => c.status === 'archived')
  return (
    <>
      <p className={`mb-3 ${note}`}>Choose a class to add, transfer or remove its students.</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {open.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => choose(c.id)} className={`block h-full w-full rounded-3xl p-5 text-left ${tones[c.tone]} ${ring}`}>
              <span className="block text-sm text-night/60">{c.code}</span>
              <span className="mt-1 block font-display text-lg font-semibold tracking-tight">{classTitle(c)}</span>
              <span className="mt-2 block text-sm">{active(c).length} of {c.capacity} enrolled</span>
              <span className="block text-sm text-night/60">{c.students.filter(pendingInvite).length} invitations pending</span>
            </button>
          </li>
        ))}
      </ul>
      {past.length > 0 && (
        <>
          <h3 className="mt-5 mb-2 text-sm font-semibold">Archived classes, enrolment history</h3>
          <ul className="flex flex-wrap gap-2">{past.map((c) => <li key={c.id}><button type="button" className={`rounded-full border border-night/12 bg-white px-4 py-2 text-sm ${ring}`} onClick={() => choose(c.id)}>{classTitle(c)}, {c.academicYear}</button></li>)}</ul>
        </>
      )}
    </>
  )
}

/* One row per student account, however many of your classes they are enrolled in. */
function Directory() {
  const data = useData()
  const { classes } = data
  const open = classes.filter((c) => c.status !== 'archived')
  const accounts = accountsOf(data)
  const [classId, setClassId] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [only, setOnly] = useState('')
  const [panel, setPanel] = useState(null) // {type: 'add'|'edit'|'enrol'|'import'|'profile', account?}
  const close = () => setPanel(null)

  const rows = [...accounts.values()].map((s) => {
    const enrolled = s.classes.filter((x) => x.record.status === 'active' && x.cls.status !== 'archived')
    const counted = (classId && classId !== 'none' ? s.classes.filter((x) => x.cls.id === classId) : enrolled).map(({ cls, record }) => ({ cls, a: attendance(cls, record.id).percent, t: total(cls, record.id), why: riskReasons(cls, record.id) }))
    return { s, enrolled, state: accountStatus(data, s), a: average(counted.map((x) => x.a)), t: average(counted.map((x) => x.t)), risk: counted.some((x) => x.why.length) }
  }).filter((r) => (!classId || (classId === 'none' ? !r.enrolled.length : r.s.classes.some((x) => x.cls.id === classId)))
    && (!status || r.state === status) && (!only || r.risk) && `${r.s.name} ${r.s.register} ${r.s.email}`.toLowerCase().includes(search.toLowerCase()))
  const out = () => [['Name', 'Student ID', 'Email', 'Phone', 'Department', 'Programme', 'Semester', 'Account', 'Enrolled classes', 'Attendance %', 'Marks %'],
    ...rows.map(({ s, enrolled, state, a, t }) => [s.name, s.register, s.email, s.phone ?? '', s.department ?? '', s.programme ?? '', s.semester ?? '', ACCOUNT[state][0], enrolled.map((x) => classTitle(x.cls)).join('; '), a ?? '', t ?? ''])]

  const hold = async (s, to) => await confirm(`${to === 'suspended' ? 'Suspend' : 'Deactivate'} ${s.name}?`, 'They leave the rosters of your current classes and lose access to them until you restore the account. Attendance, marks and history are kept.', to === 'suspended' ? 'Suspend' : 'Deactivate')
    && (setAccountStatus(s, to), toast(`${s.name} is now ${to}`))
  const restore = (s) => {
    const full = setAccountStatus(s, 'active')
    toast(full.length ? `Account restored. No free seat in ${full.map(classTitle).join(', ')}, so restore that enrolment later.` : `${s.name} is restored`, full.length ? 'bad' : undefined)
  }
  const edit = (account) => setPanel({ type: 'edit', account })

  if (panel?.type === 'import') return <ImportStudents accounts={accounts} classes={open} onDone={close} />

  return (
    <>
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Search value={search} onChange={setSearch} label="Search name, ID or email" />
          <Pick label="Class" value={classId} onChange={setClassId} options={[['', 'All classes'], ['none', 'Not in a current class'], ...classes.map(classOption)]} />
          <Pick label="Account status" value={status} onChange={setStatus} options={[['', 'All statuses'], ...Object.entries(ACCOUNT).map(([k, [t]]) => [k, t])]} />
          <Pick label="Show" value={only} onChange={setOnly} options={[['', 'Everyone'], ['risk', 'Needs support']]} />
        </div>
        <Button variant="light" disabled={!rows.length} onClick={() => download('Students.xlsx', xlsx(out()))}>Excel</Button>
        <Button variant="light" disabled={!rows.length} onClick={() => download('Students.csv', csv(out()))}>CSV</Button>
        <Button variant="light" onClick={() => setPanel({ type: 'import' })}><Upload size={15} aria-hidden /> Bulk import</Button>
        <Button onClick={() => setPanel({ type: 'add' })}><Plus size={16} aria-hidden /> Add student</Button>
      </Bar>

      {panel?.type === 'add' && (
        <FormDrawer wrap={Panel} title="Add a student" submit="Add student" onClose={close}
          initial={{ semester: 1, send: true }}
          fields={[{ name: 'classId', label: 'Enrol into', type: 'select', options: [['', 'No class yet'], ...open.map(classOption)], check: (v) => v && seatsLeft(open.find((c) => c.id === v)) < 1 && 'That class is full.' },
            ...studentFields(null, null, accounts), { name: 'send', label: 'Email the invitation now', type: 'checkbox', show: (v) => v.classId }]}
          onSubmit={({ classId: to, send, ...details }) => {
            const target = open.find((c) => c.id === to)
            if (!target) {
              if (accounts.has(accountKey(details))) return toast(`${details.register} is already in the directory`, 'bad')
              fileStudents([details])
              return toast(`Added ${details.name}`)
            }
            const ids = enrol(data, target, [details], `Enrolled ${details.name}`)
            if (send && ids.length) sendInvites(target.id, ids)
          }} />
      )}
      {panel?.type === 'edit' && (
        <FormDrawer wrap={Panel} key={panel.account.register} title={`Edit ${panel.account.name}`} submit="Save" initial={panel.account} fields={studentFields(null, panel.account, accounts)} onClose={close}
          onSubmit={(v) => { saveProfile(panel.account, v); toast(`Saved ${v.name}`) }} />
      )}
      {panel?.type === 'enrol' && <AddToClass key={panel.account.register} data={data} account={panel.account} classes={open} onClose={close} />}

      <p className={`mb-3 ${note}`}>{rows.length} student accounts. Attendance and marks are averaged over the classes shown.</p>
      <Table head={['Student', 'Student ID', 'Classes', 'Attendance', 'Marks', 'Account', '']} empty="No students match." rows={rows.map(({ s, enrolled, state, a, t, risk }) => ({
        key: s.register,
        sort: [s.name, s.register, enrolled.length, a ?? -1, t ?? -1, state],
        cells: [
          <button type="button" className={`${link} !no-underline text-left`} onClick={() => setPanel({ type: 'profile', account: s })}><span className="block font-semibold text-night">{s.name}</span><span className="text-xs font-normal text-night/50">{s.email}</span></button>,
          s.register,
          enrolled.length ? <span className="flex flex-col items-start gap-1">{enrolled.map(({ cls }) => <a key={cls.id} className={link} href={`/teacher/students?class=${cls.id}`}>{cls.code} {cls.section}</a>)}</span> : <span className="text-night/50">None</span>,
          a == null ? '-' : <Chip tone={risk ? 'bad' : 'good'}>{a}%</Chip>, t ?? '-',
          <Chip tone={ACCOUNT[state][1]}>{ACCOUNT[state][0]}</Chip>,
          <span className="flex justify-end"><ActionMenu label={`Actions for ${s.name}`} items={[
            ['View profile', () => setPanel({ type: 'profile', account: s })],
            ['Edit details', () => edit(s)],
            ['active', 'pending'].includes(state) && ['Add to class', () => setPanel({ type: 'enrol', account: s })],
            state !== 'suspended' && ['Suspend account', () => hold(s, 'suspended')],
            state !== 'inactive' && ['Deactivate account', () => hold(s, 'inactive')],
            ['suspended', 'inactive'].includes(state) && ['Restore account', () => restore(s)],
            s.classes.length > 0 && ['Message', () => { window.location.href = `/teacher/messages?to=${s.id}` }],
          ]} /></span>,
        ],
      }))} />
      {panel?.type === 'profile' && <StudentProfile register={panel.account.register} onClose={close} onEdit={edit} />}
    </>
  )
}

function AddToClass({ data, account, classes, onClose }) {
  const free = classes.filter((c) => !active(c).some((s) => accountKey(s) === accountKey(account)))
  if (!free.length) return <Panel title={`Add ${account.name} to a class`} onClose={onClose}><p className={note}>They are already in all your current classes.</p></Panel>
  return (
    <FormDrawer wrap={Panel} title={`Add ${account.name} to a class`} submit="Enrol" onClose={onClose} initial={{ send: true }}
      fields={[{ name: 'to', label: 'Class', type: 'select', options: free.map(classOption), check: (v) => seatsLeft(free.find((c) => c.id === v)) < 1 && 'That class is full.' }, { name: 'send', label: 'Email the invitation now', type: 'checkbox' }]}
      onSubmit={({ to, send }) => {
        const ids = enrol(data, free.find((c) => c.id === to), [account], `Enrolled ${account.name}`)
        if (!ids.length) return
        toast(`Enrolled ${account.name}`)
        if (send) sendInvites(to, ids)
      }} />
  )
}

/* a file can fill a class, or only the directory */
function ImportStudents({ accounts, classes, onDone }) {
  const data = useData()
  const [to, setTo] = useState('')
  const cls = data.classes.find((c) => c.id === to)
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-medium">Enrol into <Pick label="Enrol into" value={to} onChange={setTo} options={[['', 'No class yet'], ...classes.map(classOption)]} /></div>
      <Import key={to} cls={cls} accounts={accounts} onDone={onDone} onAdd={(rows, note) => (cls ? enrol(data, cls, rows, note) : (fileStudents(rows), []))} />
    </>
  )
}

function Requests({ rows }) {
  const data = useData()
  if (!rows.length) return <Empty>No requests are waiting. Students send them with a class code; turn that on from a class in Class enrolments.</Empty>
  return (
    <Card>
      <ul className="divide-y divide-night/8 text-sm">
        {rows.map(({ c, r }) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <span><span className="block font-semibold">{r.name}</span><span className="text-night/55">{r.register}, {r.email}</span><span className="block text-night/55">Wants to join {classTitle(c)}, {Math.max(0, seatsLeft(c))} seats free</span>{c.prerequisites?.length > 0 && <span className="block text-night/55">Confirmed: {c.prerequisites.join('; ')}</span>}</span>
            <span className="flex gap-2"><Button onClick={() => decideRequest(data, c, r, true)}>Approve</Button><Button variant="light" onClick={() => decideRequest(data, c, r, false)}>Decline</Button></span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Invitations() {
  const data = useData()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const all = data.classes.filter((c) => c.status !== 'archived').flatMap((c) => active(c).map((s) => ({ c, s, state: s.invite?.status ?? 'Not sent' })))
  const rows = all.filter((r) => (!status || r.state === status) && `${r.s.name} ${r.s.email} ${classTitle(r.c)}`.toLowerCase().includes(search.toLowerCase()))
  const waiting = rows.filter((r) => r.state !== 'Sent' && r.state !== 'Pending')
  const sendAll = () => {
    for (const [id, list] of Map.groupBy(waiting, (r) => r.c.id)) sendInvites(id, list.map((r) => r.s.id))
  }
  const cancel = (c, s) => updateClass(c.id, (x) => { x.students.find((y) => y.id === s.id).invite = { status: 'Not sent', at: '' } }, `Cancelled the invitation for ${s.name}`)
  return (
    <>
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Search value={search} onChange={setSearch} label="Search invitations" />
          <Pick label="Invitation status" value={status} onChange={setStatus} options={[['', 'All statuses'], ...Object.keys(inviteTone).map((k) => [k, k])]} />
        </div>
        <Button disabled={!waiting.length} onClick={sendAll}>Send {waiting.length} unsent</Button>
      </Bar>
      <p className={`mb-3 ${note}`}>Invitations are simulated. No email leaves this browser.</p>
      <Table head={['Student', 'Class', 'Status', 'Last attempt', '']} empty="No invitations match." rows={rows.map(({ c, s, state }) => ({
        key: `${c.id}-${s.id}`,
        sort: [s.name, classTitle(c), state, s.invite?.at ?? ''],
        cells: [
          <><span className="block font-medium">{s.name}</span><span className="text-xs text-night/50">{s.email}</span></>,
          classTitle(c),
          <Chip tone={inviteTone[state]}>{state}</Chip>,
          s.invite?.at ? niceWhen(s.invite.at) : '-',
          <span className="flex justify-end gap-3">
            {state !== 'Pending' && <button type="button" className={link} onClick={() => sendInvites(c.id, [s.id])}>{state === 'Not sent' ? 'Send' : 'Resend'}</button>}
            {state !== 'Not sent' && state !== 'Pending' && <button type="button" className={link} onClick={() => cancel(c, s)}>Cancel</button>}
          </span>,
        ],
      }))} />
    </>
  )
}
