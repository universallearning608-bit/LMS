import { Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Heading, Progress } from '../../../components/portal/ui'
import { Chip, field, FormDrawer, note, Pick, Search, Stats } from '../../teacher/components/kit'
import { niceDate, niceWhen } from '../../teacher/lib/grades'
import { csv, download } from '../../teacher/lib/office'
import { confirm, toast } from '../../teacher/services/notify'
import { DataTable, Exports, Facts, Intro, options, Panel, Spacer, Status, Toolbar, unique } from '../components/kit'
import { act, useActivity, useAdmin, useCan, useInstitution } from '../services/store'

export function ImportExport() {
  const s = useAdmin()
  const can = useCan('logs')
  const addEducators = useCan('educators')
  const { classes, students } = useInstitution()
  const sets = [
    ['educators', 'Educator accounts', ['Name', 'Employee ID', 'Email', 'Department', 'Designation', 'Status'], s.educators.map((e) => [e.name, e.employeeId, e.email, e.department, e.designation, e.status])],
    ['students', 'Student directory', ['Name', 'Student ID', 'Email', 'Department', 'Programme', 'Status'], students.map((x) => [x.name, x.register, x.email, x.department, x.programme, x.status])],
    ['classes', 'Classes', ['Class', 'Code', 'Department', 'Educator', 'Status', 'Students'], classes.map((c) => [c.title, c.code, c.department, c.educator?.name ?? '', c.status, c.enrolled])],
    ['enrolments', 'Enrolments with attendance and results', ['Student ID', 'Name', 'Class', 'Status'], classes.flatMap((c) => c.students.map((x) => [x.register, x.name, c.title, x.status]))],
  ]
  return (
    <>
      <Panel title="Import">
        <p className="text-sm text-night/65">Educators can be imported in bulk. Students are added by educators, class by class.</p>
        <Button className="mt-3" disabled={!addEducators} onClick={() => { window.location.href = '/admin/educators?import=1' }}><Upload size={15} aria-hidden />Import educators</Button>
      </Panel>
      <Panel title="Import history">
        <DataTable rows={s.imports} empty="Nothing has been imported yet." columns={[['When', (r) => niceWhen(r.at), (r) => r.at], ['File', (r) => r.file], ['Imported', (r) => r.added], ['Failed', (r) => r.failed]]} />
      </Panel>
      <h2 className="font-display text-lg font-semibold">Export</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {sets.map(([key, title, head, rows]) => <Card key={key}><Heading>{title}</Heading><p className={`${note} mb-3`}>{rows.length} records</p><Toolbar>{can ? <Exports name={key} head={head} rows={rows} /> : <span className={note}>Your role cannot export from here.</span>}</Toolbar></Card>)}
      </div>
    </>
  )
}

export function Logs() {
  const all = useActivity()
  const [find, setFind] = useState('')
  const [type, setType] = useState('')
  const [user, setUser] = useState('')
  const [from, setFrom] = useState('')
  const rows = all.filter((a) => (!type || a.type === type) && (!user || a.user === user) && (!from || new Date(a.at).toLocaleDateString('en-CA') >= from) && `${a.action} ${a.entity} ${a.user}`.toLowerCase().includes(find.trim().toLowerCase()))
  return (
    <>
      <Toolbar>
        <Search value={find} onChange={setFind} label="Search the log" />
        <Pick label="Type" value={type} onChange={setType} options={options(unique(all.map((a) => a.type)), 'All types')} />
        <Pick label="User" value={user} onChange={setUser} options={options(unique(all.map((a) => a.user)), 'All users')} />
        <label className="text-sm">Since <input type="date" className={`${field} !mt-0 !w-auto`} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <Spacer /><Exports name="activity log" head={['Action', 'User', 'Date', 'Time', 'Affected', 'Type']} rows={rows.map((a) => [a.action, a.user, new Date(a.at).toLocaleDateString('en-CA'), new Date(a.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), a.entity, a.type])} />
      </Toolbar>
      <DataTable rows={rows} size={15} columns={[['Action', (a) => <b className="font-medium">{a.action}</b>, (a) => a.action], ['User', (a) => a.user, (a) => a.user], ['Date', (a) => <span className="whitespace-nowrap">{niceDate(new Date(a.at).toLocaleDateString('en-CA'))}</span>, (a) => new Date(a.at).getTime()], ['Time', (a) => new Date(a.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })], ['Affected', (a) => a.entity], ['Type', (a) => <Chip>{a.type}</Chip>, (a) => a.type]]} />
      <Intro>This log is kept in the browser for the prototype. A real audit log must be written by the server.</Intro>
    </>
  )
}

export function InstitutionSettings() {
  const s = useAdmin()
  const can = useCan('settings')
  const [v, setV] = useState(s.settings)
  const valid = [v.attendanceThreshold, v.passMark].every((n) => n !== '' && n >= 0 && n <= 100)
  const dirty = JSON.stringify(v) !== JSON.stringify(s.settings)
  const number = (key, label, hint) => <label className="block text-sm font-medium">{label}<input type="number" min={0} max={100} disabled={!can} className={field} value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value === '' ? '' : Number(e.target.value) })} /><span className="mt-1 block text-xs font-normal text-night/50">{hint}</span></label>
  const box = (key, label) => <label className="flex items-center gap-3 text-sm"><input type="checkbox" disabled={!can} className="size-4 accent-night" checked={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.checked })} />{label}</label>
  return (
    <Card className="max-w-xl space-y-4">
      {number('attendanceThreshold', 'Attendance threshold (%)', 'Students below this are flagged across the admin portal.')}
      {number('passMark', 'Pass mark (%)', 'Used for pass and fail figures in the admin portal.')}
      {box('emailAlerts', 'Email alerts to administrators (simulated)')}
      {box('weeklyDigest', 'Weekly summary (simulated)')}
      {box('lockResults', 'Administrators cannot edit published marks')}
      {!valid && <p className="text-sm text-[#a4452b]">Enter percentages from 0 to 100.</p>}
      <Button disabled={!can || !valid || !dirty} onClick={() => act('Updated institution settings', `Threshold ${v.attendanceThreshold}%, pass mark ${v.passMark}%`, 'Institution', (d) => { d.settings = v }, 'Settings saved')}>Save settings</Button>
    </Card>
  )
}

const PAYMENTS = [['INV-2026-014', '2026-07-01', 'Annual plan 2026-27', 240000], ['INV-2025-011', '2025-07-01', 'Annual plan 2025-26', 210000], ['INV-2025-019', '2025-11-12', 'Extra storage, 50 GB', 18000]]
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`

export function Billing() {
  const s = useAdmin()
  const can = useCan('billing')
  const { students, educators } = useInstitution()
  const [form, setForm] = useState(false)
  const limits = [['Students', students.length, 1500, ''], ['Educators', educators.length, 100, ''], ['Administrators', s.staff.length, 10, ''], ['Storage', 38, 100, ' GB']]
  const invoice = ([id, date, what, amount]) => { download(`${id}.csv`, csv([['SAMPLE INVOICE, NOT A REAL BILL'], ['Invoice', id], ['Date', date], ['Item', what], ['Amount (INR)', amount]])); toast('Sample invoice downloaded') }
  const pay = async () => {
    if (await confirm('Renew the plan?', 'This is a demonstration. No money is taken and no payment details are asked for.', 'Record demo renewal')) act('Requested demo renewal', 'Campus plan', 'Billing', (d) => { d.overrides.renewal = new Date().toISOString() }, 'Demo renewal recorded. No payment was made.')
  }
  return (
    <>
      <p className="rounded-2xl bg-warning/25 px-4 py-2.5 text-sm">Demonstration only. Plan, prices and invoices are sample data and no payment gateway is connected.</p>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Heading>Campus plan <Status value="active" /></Heading>
          <Toolbar><Button variant="light" disabled={!can} onClick={() => setForm(true)}>Ask to change plan</Button><Button disabled={!can} onClick={pay}>Renew (demo)</Button></Toolbar>
        </div>
        <Facts items={[['Valid from', niceDate('2026-07-01')], ['Valid until', niceDate('2027-06-30')], ['Renewal date', niceDate('2027-07-01')], ['Annual fee', rupees(240000)], ['Last demo renewal request', s.overrides.renewal && niceWhen(s.overrides.renewal)]]} />
      </Card>
      <Stats items={limits.map(([name, used, max, unit]) => [`${name}, limit ${max}${unit}`, `${used}${unit}`])} />
      <Panel title="Usage"><div className="space-y-3">{limits.map(([name, used, max]) => <div key={name}><p className="mb-1 flex justify-between text-sm"><span>{name}</span><span className="text-night/50">{Math.round((used / max) * 100)}%</span></p><Progress label={name} value={Math.min(100, Math.round((used / max) * 100))} bar="bg-rotation-3" /></div>)}</div></Panel>
      <h2 className="font-display text-lg font-semibold">Payment and invoice history</h2>
      <DataTable rows={PAYMENTS} keyOf={(r) => r[0]} columns={[['Invoice', (r) => r[0]], ['Paid on', (r) => niceDate(r[1]), (r) => r[1]], ['Description', (r) => r[2]], ['Amount', (r) => rupees(r[3]), (r) => r[3]], ['Status', () => <Chip tone="good">Paid (sample)</Chip>], ['Invoice file', (r) => <Button variant="light" disabled={!can} onClick={() => invoice(r)}><Download size={14} aria-hidden />Download</Button>]]} />
      {form && <FormDrawer title="Ask to change plan" submit="Record request" onClose={() => setForm(false)} fields={[{ name: 'plan', label: 'Plan', type: 'select', options: options(['Campus plan, larger limits', 'Extra storage', 'Multi-campus plan']) }, { name: 'why', label: 'What do you need?', type: 'textarea', required: true }]} onSubmit={(v) => act('Requested plan change (demo)', v.plan, 'Billing', null, 'Request recorded in this browser. Nothing was sent.')} />}
    </>
  )
}
