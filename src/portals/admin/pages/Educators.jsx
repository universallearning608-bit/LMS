import { ArrowLeft, KeyRound, Pencil, Send, Upload, UserCheck, UserPlus, UserX } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button, Card, Drawer, Tabs } from '../../../components/portal/ui'
import { Empty, FormDrawer, link, Pick, Search, Stats } from '../../teacher/components/kit'
import { average, niceDate, niceWhen } from '../../teacher/lib/grades'
import { confirm } from '../../teacher/services/notify'
import { uid } from '../../teacher/services/teacherApi'
import { Avatar, DataTable, Exports, Facts, Meter, options, Panel, Person, pct, query, Spacer, Status, Toolbar, unique } from '../components/kit'
import { act, sessionsOf, useActivity, useAdmin, useCan, useInstitution } from '../services/store'
import ImportEducators from './ImportEducators'

export const DESIGNATIONS = ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Teacher', 'Lab Instructor']
export const EMPLOYMENT = ['Full time', 'Part time', 'Contract', 'Visiting']
const ACCOUNT_ROLES = ['Educator', 'Department head']

export function educatorFields(s, editing) {
  const taken = (key, label) => (v) => (s.educators.some((e) => e.id !== editing && e[key].toLowerCase() === v.trim().toLowerCase()) ? `Another educator has this ${label}.` : '')
  return [
    { name: 'name', label: 'Full name', required: true, check: (v) => (v.trim() && v.trim().length < 3 ? 'Enter the full name.' : '') },
    { name: 'employeeId', label: 'Employee ID', required: true, check: taken('employeeId', 'employee ID') },
    { name: 'email', label: 'Email', type: 'email', required: true, check: taken('email', 'email') },
    { name: 'phone', label: 'Phone number', required: true, check: (v) => (v && v !== '98••• ••210' && !/^\+?[\d\s-]{7,15}$/.test(v) ? 'Enter a valid phone number.' : '') },
    { name: 'department', label: 'Department', type: 'select', options: options(s.departments.filter((d) => d.status === 'active').map((d) => d.name)) },
    { name: 'designation', label: 'Designation', type: 'select', options: options(DESIGNATIONS) },
    { name: 'employment', label: 'Employment type', type: 'select', options: options(EMPLOYMENT) },
    { name: 'joined', label: 'Joining date', type: 'date', required: true },
    { name: 'role', label: 'Account role', type: 'select', options: options(ACCOUNT_ROLES) },
    { name: 'status', label: 'Account activation', type: 'select', options: [['invited', 'Invite (activates when accepted)'], ['active', 'Active now'], ['inactive', 'Inactive']] },
  ]
}
/* small square copy, so a photo does not fill browser storage */
const readPhoto = (file) => new Promise((resolve) => {
  const img = new Image()
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 128
    const side = Math.min(img.width, img.height)
    c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128)
    URL.revokeObjectURL(img.src); resolve(c.toDataURL('image/jpeg', 0.8))
  }
  img.onerror = () => resolve('')
  img.src = URL.createObjectURL(file)
})
function PhotoField({ name, value, onChange }) {
  return (
    <label className="flex items-center gap-3 text-sm font-medium">
      <Avatar name={name || 'New'} photo={value} size="size-14" />
      <span>Profile photo<input type="file" accept="image/*" className="mt-1 block text-sm font-normal" onChange={async (e) => e.target.files[0] && onChange(await readPhoto(e.target.files[0]))} /></span>
    </label>
  )
}

function AddEducator({ onClose }) {
  const s = useAdmin()
  const [values, setValues] = useState(null)
  const [photo, setPhoto] = useState('')
  const [editing, setEditing] = useState(true)
  const previewing = useRef(false) // the form closes itself after submit; that is not a cancel
  const add = () => {
    act('Added educator', values.name, 'Educator', (d) => { d.educators.unshift({ ...values, photo, id: `f-${uid()}` }) }, values.status === 'invited' ? 'Educator added. The invitation is simulated: no email is sent.' : 'Educator added')
    onClose()
  }
  if (editing) {
    return (
      <FormDrawer key="form" title="Add educator" submit="Preview" fields={educatorFields(s)} initial={values ?? { joined: new Date().toLocaleDateString('en-CA') }}
        onSubmit={(v) => { previewing.current = true; setValues(v); setEditing(false) }} onClose={() => (previewing.current ? (previewing.current = false) : onClose())}>
        <PhotoField value={photo} onChange={setPhoto} />
      </FormDrawer>
    )
  }
  return (
    <Drawer title="Check before adding" onClose={onClose}>
      <div className="mb-4 flex items-center gap-3"><Avatar name={values.name} photo={photo} size="size-14" /><div><p className="font-semibold">{values.name}</p><p className="text-sm text-night/55">{values.designation}, {values.department}</p></div></div>
      <Facts items={[['Employee ID', values.employeeId], ['Email', values.email], ['Phone', values.phone], ['Employment type', values.employment], ['Joining date', niceDate(values.joined)], ['Account role', values.role], ['Activation', values.status === 'invited' ? 'Invitation' : values.status]]} />
      <div className="mt-5 flex gap-2"><Button className="flex-1" onClick={add}>Add educator</Button><Button variant="light" className="flex-1" onClick={() => setEditing(true)}>Back to edit</Button></div>
    </Drawer>
  )
}

export default function Educators() {
  const id = query().get('id')
  return id ? <EducatorProfile id={id} /> : <Directory />
}

function Directory() {
  const s = useAdmin()
  const can = useCan('educators')
  const { classes } = useInstitution()
  const [find, setFind] = useState('')
  const [dept, setDept] = useState('')
  const [status, setStatus] = useState('')
  const [role, setRole] = useState('')
  const [form, setForm] = useState(() => (query().get('add') ? 'add' : query().get('import') ? 'import' : null))
  const mine = (e) => classes.filter((c) => c.facultyId === e.id && c.status !== 'archived')
  const rows = s.educators.filter((e) => (!dept || e.department === dept) && (!status || e.status === status) && (!role || e.designation === role) && `${e.name} ${e.employeeId} ${e.email}`.toLowerCase().includes(find.trim().toLowerCase()))
  if (form === 'import') return <ImportEducators onClose={() => setForm(null)} />
  return (
    <>
      <Toolbar>
        <Search value={find} onChange={setFind} label="Search name, ID or email" />
        <Pick label="Department" value={dept} onChange={setDept} options={options(unique(s.educators.map((e) => e.department)), 'All departments')} />
        <Pick label="Designation" value={role} onChange={setRole} options={options(unique(s.educators.map((e) => e.designation)), 'All designations')} />
        <Pick label="Status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['active', 'Active'], ['invited', 'Invited'], ['inactive', 'Inactive']]} />
        <Spacer />
        <Exports name="educators" head={['Full name', 'Employee ID', 'Email', 'Department', 'Designation', 'Classes', 'Joining date', 'Status']} rows={rows.map((e) => [e.name, e.employeeId, e.email, e.department, e.designation, mine(e).length, e.joined, e.status])} />
        <Button variant="light" disabled={!can} onClick={() => setForm('import')}><Upload size={15} aria-hidden />Bulk import</Button>
        <Button disabled={!can} onClick={() => setForm('add')}><UserPlus size={15} aria-hidden />Add educator</Button>
      </Toolbar>
      <DataTable rows={rows} empty="No educators match these filters." columns={[
        ['Full name', (e) => <Person name={e.name} sub={e.email} photo={e.photo} href={`/admin/educators?id=${e.id}`} />, (e) => e.name],
        ['Employee ID', (e) => e.employeeId, (e) => e.employeeId],
        ['Department', (e) => e.department, (e) => e.department],
        ['Designation', (e) => e.designation],
        ['Classes', (e) => mine(e).length, (e) => mine(e).length],
        ['Joining date', (e) => <span className="whitespace-nowrap">{niceDate(e.joined)}</span>, (e) => e.joined],
        ['Status', (e) => <Status value={e.status} />, (e) => e.status],
        ['Actions', (e) => <a className={link} href={`/admin/educators?id=${e.id}`}>Open</a>],
      ]} />
      {form === 'add' && <AddEducator onClose={() => setForm(null)} />}
    </>
  )
}

function EducatorProfile({ id }) {
  const s = useAdmin()
  const can = useCan('educators')
  const { classes } = useInstitution()
  const activity = useActivity()
  const [edit, setEdit] = useState(false)
  const [photo, setPhoto] = useState(null)
  const [tab, setTab] = useState('overview')
  const e = s.educators.find((x) => x.id === id)
  if (!e) return <Empty>That educator was not found. <a className={link} href="/admin/educators">Back to the directory</a></Empty>
  const mine = classes.filter((c) => c.facultyId === id)
  const open = mine.filter((c) => c.status !== 'archived')
  const students = new Set(open.flatMap((c) => c.students.filter((x) => x.status === 'active').map((x) => x.register)))
  const weekAgo = new Date(Date.now() - 6 * 86400000).toLocaleDateString('en-CA')
  const weekOn = new Date().toLocaleDateString('en-CA')
  const hours = sessionsOf(open).filter((x) => x.date >= weekAgo && x.date <= weekOn).reduce((n, x) => n + (Number(x.end.slice(0, 2)) - Number(x.start.slice(0, 2))), 0)
  const change = (action, fn, message) => act(action, e.name, 'Educator', (d) => fn(d.educators.find((x) => x.id === id)), message)
  const toggle = async () => {
    const off = e.status !== 'inactive'
    if (off && !(await confirm(`Deactivate ${e.name}?`, 'The account is marked inactive. Classes and records are kept. In this prototype it does not block the educator portal.', 'Deactivate'))) return
    change(off ? 'Deactivated educator' : 'Activated educator', (x) => { x.status = off ? 'inactive' : 'active' })
  }
  const reset = async () => {
    if (await confirm(`Reset the password for ${e.name}?`, 'Simulated: no email is sent and no password changes.', 'Start reset')) change('Started password reset', () => {}, 'Password reset recorded. No email was sent.')
  }
  const own = activity.filter((a) => a.user === e.name || a.entity === e.name).slice(0, 10)
  return (
    <>
      <a href="/admin/educators" className={`${link} inline-flex items-center gap-1.5`}><ArrowLeft size={15} aria-hidden />Educator directory</a>
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={e.name} photo={e.photo} size="size-16" />
          <div className="min-w-0 grow"><h2 className="font-display text-xl font-semibold">{e.name} <Status value={e.status} /></h2><p className="text-sm text-night/55">{e.designation}, {e.department}</p></div>
          <Toolbar>
            <Button disabled={!can} onClick={() => { setPhoto(e.photo); setEdit(true) }}><Pencil size={15} aria-hidden />Edit</Button>
            <Button variant="light" disabled={!can} onClick={toggle}>{e.status === 'inactive' ? <><UserCheck size={15} aria-hidden />Activate</> : <><UserX size={15} aria-hidden />Deactivate</>}</Button>
            <Button variant="light" disabled={!can || e.status === 'inactive'} onClick={() => change('Resent invitation', (x) => { x.invitedAt = new Date().toISOString() }, 'Invitation recorded. No email was sent.')}><Send size={15} aria-hidden />Resend invitation</Button>
            <Button variant="light" disabled={!can || e.status !== 'active'} onClick={reset}><KeyRound size={15} aria-hidden />Reset password</Button>
          </Toolbar>
        </div>
      </Card>
      <Stats items={[['Assigned classes', open.length], ['Students taught', students.size], ['Teaching hours, last 7 days', hours], ['Average class result', pct(average(open.map((c) => c.performance)))]]} />
      <Tabs label="Educator sections" value={tab} onChange={setTab} options={[['overview', 'Details'], ['classes', 'Classes and performance'], ['activity', 'Recent activity']]} />
      {tab === 'overview' && <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Personal information"><Facts items={[['Full name', e.name], ['Email', e.email], ['Phone', e.phone], ['Account status', e.status], ['Invitation last sent', e.invitedAt && niceWhen(e.invitedAt)]]} /></Panel>
        <Panel title="Employment"><Facts items={[['Employee ID', e.employeeId], ['Department', e.department], ['Designation', e.designation], ['Employment type', e.employment], ['Joining date', niceDate(e.joined)], ['Account role', e.role]]} /></Panel>
      </div>}
      {tab === 'classes' && <DataTable rows={mine} empty="No classes yet. Educators create their own classes in the educator portal." columns={[
        ['Class', (c) => <a className="font-medium hover:underline" href={`/admin/classes?id=${c.id}`}>{c.title}</a>, (c) => c.title],
        ['Status', (c) => <Status value={c.status} />], ['Students', (c) => c.enrolled, (c) => c.enrolled], ['Attendance', (c) => <Meter value={c.attendancePct} />, (c) => c.attendancePct], ['Average', (c) => <Meter value={c.performance} tone="bg-rotation-3" />, (c) => c.performance], ['Curriculum', (c) => <Status value={c.curriculumStatus} />],
      ]} />}
      {tab === 'activity' && <Card>{own.length ? <ul className="divide-y divide-night/8">{own.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm"><span><b className="font-medium">{a.action}</b>: {a.entity}</span><span className="text-night/50">{niceWhen(a.at)}</span></li>)}</ul> : <p className="text-sm text-night/55">No recorded activity.</p>}</Card>}
      {edit && <FormDrawer title={`Edit ${e.name}`} fields={educatorFields(s, id)} initial={e} onClose={() => setEdit(false)} onSubmit={(v) => change('Updated educator', (x) => Object.assign(x, v, { photo: photo ?? x.photo }))}><PhotoField name={e.name} value={photo} onChange={setPhoto} /></FormDrawer>}
    </>
  )
}
