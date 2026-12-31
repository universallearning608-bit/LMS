import { ArrowLeftRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Drawer, Tabs } from '../../../components/portal/ui'
import { Chip, FormDrawer, link, Pick, Search } from '../../teacher/components/kit'
import { seatsLeft } from '../../teacher/lib/enrolment'
import { confirm } from '../../teacher/services/notify'
import { uid } from '../../teacher/services/teacherApi'
import { DataTable, Exports, Facts, Intro, Meter, options, Panel, Person, pct, Spacer, Status, Toolbar, unique } from '../components/kit'
import { act, levelOf, mergeStudents, MODULES, ROLES, setStudentStatus, transfer, useAdmin, useCan, useInstitution } from '../services/store'

export function Students() {
  const { students, duplicates, classes } = useInstitution()
  const can = useCan('students')
  const [find, setFind] = useState('')
  const [f, setF] = useState({ department: '', programme: '', year: '', status: '', flag: '' })
  const [openKey, setOpen] = useState(null)
  const set = (k) => (v) => setF({ ...f, [k]: v })
  const rows = students.filter((x) => (!f.department || x.department === f.department) && (!f.programme || x.programme === f.programme) && (!f.year || x.academicYear === f.year) && (!f.status || x.status === f.status) && (!f.flag || x.atRisk) && `${x.name} ${x.register} ${x.email}`.toLowerCase().includes(find.trim().toLowerCase()))
  const student = students.find((x) => x.key === openKey)
  const active = students.filter((x) => x.status === 'active').length
  return (
    <>
      <Intro>Educators add students to their classes. This is the combined record: {students.length} students, {active} active.</Intro>
      <Toolbar>
        <Search value={find} onChange={setFind} label="Search name, ID or email" />
        <Pick label="Department" value={f.department} onChange={set('department')} options={options(unique(students.map((x) => x.department)), 'All departments')} />
        <Pick label="Programme" value={f.programme} onChange={set('programme')} options={options(unique(students.map((x) => x.programme)), 'All programmes')} />
        <Pick label="Academic year" value={f.year} onChange={set('year')} options={options(unique(students.map((x) => x.academicYear)), 'All years')} />
        <Pick label="Status" value={f.status} onChange={set('status')} options={[['', 'All statuses'], ['active', 'Active'], ['inactive', 'Inactive'], ['suspended', 'Suspended']]} />
        <Pick label="Support" value={f.flag} onChange={set('flag')} options={[['', 'All students'], ['risk', 'Needs support']]} />
        <Spacer />
        <Exports name="students" head={['Name', 'Student ID', 'Email', 'Department', 'Programme', 'Academic year', 'Classes', 'Educators', 'Attendance %', 'Performance %', 'Status']} rows={rows.map((x) => [x.name, x.register, x.email, x.department, x.programme, x.academicYear, x.current.map((c) => c.cls.subject).join('; '), x.educators.join('; '), x.attendancePct ?? '', x.performance ?? '', x.status])} />
      </Toolbar>
      {duplicates.length > 0 && <Panel title={`Possible duplicate records (${duplicates.length})`}>
        <ul className="divide-y divide-night/8">{duplicates.slice(0, 4).map(([a, b]) => (
          <li key={a.key + b.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
            <span><b className="font-medium">{a.name}</b>: {a.register} and {b.register}</span>
            <span className="flex gap-2">{[[a, b], [b, a]].map(([keep, drop]) => <Button key={keep.key} variant="light" disabled={!can} onClick={async () => { if (await confirm(`Keep ${keep.register}?`, `Records under ${drop.register} move to ${keep.register}. This cannot be undone. Check they really are the same person.`, 'Merge')) mergeStudents(keep, drop) }}>Keep {keep.register}</Button>)}</span>
          </li>
        ))}</ul>
      </Panel>}
      <DataTable rows={rows} keyOf={(x) => x.key} columns={[
        ['Student', (x) => <Person name={x.name} sub={x.email} />, (x) => x.name],
        ['Student ID', (x) => x.register, (x) => x.register],
        ['Programme', (x) => <span className="whitespace-nowrap">{x.programme}</span>, (x) => x.programme],
        ['Year', (x) => <span className="whitespace-nowrap">{x.academicYear}</span>],
        ['Classes', (x) => x.current.length, (x) => x.current.length],
        ['Educators', (x) => <span className="text-xs">{x.educators.join(', ') || '-'}</span>],
        ['Attendance', (x) => <Meter value={x.attendancePct} />, (x) => x.attendancePct],
        ['Performance', (x) => <Meter value={x.performance} tone="bg-rotation-3" />, (x) => x.performance],
        ['Status', (x) => <Status value={x.status} />, (x) => x.status],
        ['Actions', (x) => <button type="button" className={link} onClick={() => setOpen(x.key)}>Open</button>],
      ]} />
      {student && <StudentDrawer student={student} classes={classes} can={can} onClose={() => setOpen(null)} />}
    </>
  )
}

function StudentDrawer({ student, classes, can, onClose }) {
  const [move, setMove] = useState(null)
  const inactive = student.status !== 'active'
  const toggle = async () => {
    if (!inactive && !(await confirm(`Deactivate ${student.name}?`, 'They leave current class rosters. Their records are kept and activating restores them.', 'Deactivate'))) return
    setStudentStatus(student, inactive ? 'active' : 'inactive')
  }
  const targets = move ? classes.filter((c) => c.status === 'published' && c.department === move.department && seatsLeft(c) > 0 && !student.current.some((x) => x.cls.id === c.id)) : []
  if (move) {
    return (
      <FormDrawer title="Transfer to another class" submit="Transfer" onClose={() => setMove(null)}
        fields={[{ name: 'to', label: `Move from ${move.subject} to`, type: 'select', required: true, options: targets.length ? targets.map((c) => [c.id, `${c.title} (${c.enrolled}/${c.capacity})`]) : [['', 'No other class with seats in this department']] }]}
        onSubmit={(v) => transfer(student, move, targets.find((c) => c.id === v.to))} />
    )
  }
  return (
    <Drawer title={student.name} onClose={onClose} wide>
      <Facts items={[['Student ID', student.register], ['Email', student.email], ['Department', student.department], ['Programme', student.programme], ['Attendance', pct(student.attendancePct)], ['Performance', pct(student.performance)], ['Account status', student.status]]} />
      <h3 className="mt-5 mb-2 font-display font-semibold">Enrolled classes</h3>
      <ul className="divide-y divide-night/8 text-sm">
        {student.current.map(({ cls }) => <li key={cls.id} className="flex items-center justify-between gap-3 py-2.5"><span><b className="font-medium">{cls.title}</b><span className="block text-night/55">{cls.educator?.name ?? 'No educator assigned'}</span></span><Button variant="light" disabled={!can || inactive} onClick={() => setMove(cls)}><ArrowLeftRight size={14} aria-hidden />Transfer</Button></li>)}
        {!student.current.length && <li className="py-2.5 text-night/55">Not in any current class.</li>}
      </ul>
      <Button className="mt-5" variant={inactive ? 'dark' : 'light'} disabled={!can} onClick={toggle}>{inactive ? 'Activate account' : 'Deactivate account'}</Button>
    </Drawer>
  )
}

export function Staff() {
  const s = useAdmin()
  const can = useCan('staff')
  const [form, setForm] = useState(null)
  const roles = ['admin', 'coordinator', 'head'].map((r) => [r, ROLES[r][0]])
  const lastAdmin = (u) => u.role === 'admin' && u.status === 'active' && s.staff.filter((x) => x.role === 'admin' && x.status === 'active').length === 1
  const save = (v) => act(form.id ? 'Updated administrator' : 'Added staff member', `${v.name} (${ROLES[v.role][0]})`, 'Permission', (d) => {
    if (form.id) Object.assign(d.staff.find((u) => u.id === form.id), v)
    else d.staff.push({ ...v, id: uid(), status: 'invited' })
  }, form.id ? undefined : 'Staff member added. The invitation is simulated: no email is sent.')
  const toggle = async (u) => {
    const off = u.status !== 'inactive'
    if (off && !(await confirm(`Deactivate ${u.name}?`, 'They lose administrative access until activated again.', 'Deactivate'))) return
    act(off ? 'Deactivated staff account' : 'Activated staff account', u.name, 'Permission', (d) => { d.staff.find((x) => x.id === u.id).status = off ? 'inactive' : 'active' })
  }
  return (
    <>
      <Toolbar><Intro>People who help run the institution from this portal.</Intro><Spacer /><Button disabled={!can} onClick={() => setForm({})}><Plus size={15} aria-hidden />Add staff member</Button></Toolbar>
      <div className="grid gap-3 md:grid-cols-2">
        {s.staff.map((u) => (
          <Card key={u.id}>
            <div className="flex items-start justify-between gap-3"><Person name={u.name} sub={u.email} /><Status value={u.status} /></div>
            <p className="mt-3 text-sm text-night/65">{u.title}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2"><Chip>{ROLES[u.role][0]}</Chip><Spacer />
              <Button variant="light" disabled={!can} onClick={() => setForm(u)}>Edit</Button>
              <Button variant="light" disabled={!can || lastAdmin(u)} title={lastAdmin(u) ? 'The only active administrator cannot be deactivated' : undefined} onClick={() => toggle(u)}>{u.status === 'inactive' ? 'Activate' : 'Deactivate'}</Button>
            </div>
          </Card>
        ))}
      </div>
      {form && <FormDrawer title={form.id ? 'Edit staff member' : 'Add staff member'} initial={form} onSubmit={save} onClose={() => setForm(null)} fields={[
        { name: 'name', label: 'Full name', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true, check: (v) => (s.staff.some((u) => u.id !== form.id && u.email.toLowerCase() === v.trim().toLowerCase()) ? 'This email is already used.' : '') },
        { name: 'title', label: 'Job title', required: true },
        { name: 'role', label: 'Role', type: 'select', options: roles, check: (v) => (form.id && lastAdmin(form) && v !== 'admin' ? 'Keep at least one administrator.' : '') },
      ]} />}
    </>
  )
}

const OWN_ACCESS = {
  educator: ['Create and manage their own classes', 'Add students to their classes', 'Teach, mark attendance, assess and publish results', 'Post to their own classes'],
  student: ['See their own classes and materials', 'Submit work and take assessments', 'See their own attendance and results', 'Message their teachers'],
}

export function Roles() {
  const s = useAdmin()
  const can = useCan('staff')
  const [role, setRole] = useState('coordinator')
  const own = OWN_ACCESS[role]
  const locked = role === 'admin' || Boolean(own)
  const change = (module, name, level) => act('Changed permissions', `${ROLES[role][0]}: ${name} set to ${level === 'none' ? 'No access' : level}`, 'Permission', (d) => { d.permissions[role][module] = level })
  return (
    <>
      <Tabs label="Role" value={role} onChange={setRole} options={Object.entries(ROLES).map(([k, v]) => [k, v[0]])} />
      <Panel title={ROLES[role][0]}>
        <p className="text-sm text-night/65">{ROLES[role][1]}</p>
        {role === 'admin' && <p className="mt-2 text-sm text-night/55">Always has full access, so the institution cannot lock itself out.</p>}
        {own && <>
          <p className="mt-2 rounded-2xl bg-warning/20 px-4 py-2.5 text-sm">This role cannot be given administrative access.</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{own.map((x) => <li key={x}>{x}</li>)}</ul>
        </>}
      </Panel>
      <Card className="!p-0">
        <ul className="divide-y divide-night/8">{MODULES.map(([key, name]) => (
          <li key={key} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
            <span className="font-medium">{name}</span>
            <Tabs label={`${name} access`} value={levelOf(s, role, key)} onChange={(v) => !locked && can && v !== levelOf(s, role, key) && change(key, name, v)} options={[['none', 'No access'], ['view', 'View'], ['manage', 'Manage']]} />
          </li>
        ))}</ul>
      </Card>
      <Intro>{locked ? 'These settings are fixed.' : 'Changes apply at once. Use “Preview as” in the top bar to see the portal as this role.'}</Intro>
    </>
  )
}
