import { Download, Plus, Upload } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Heading } from '../../../../components/portal/ui'
import { Bar, Chip, FormDrawer, Pick, Search, Stats, Table, link, note } from '../../components/kit'
import { active, attendance, average, total } from '../../lib/grades'
import { csv, download, readRoster, rosterTemplate, xlsx } from '../../lib/office'
import { classOption, classTitle } from '../../lib/classes'
import { sendInvites } from '../../services/demo'
import { accountClash, accountKey, directory } from '../../services/directory'
import { confirm, toast } from '../../services/notify'
import { uid, update, updateClass, useData } from '../../services/teacherApi'
import { tenant } from '../../services/tenant'
import { ENROLMENT, pendingInvite, seatsLeft } from '../../lib/enrolment'
import ActionMenu from '../../components/management/ActionMenu'
import StudentProfile from '../../components/management/StudentProfile'
import Panel from '../../components/content/Panel'

const key = (s) => s.register.trim().toLowerCase()
const tone = { Sent: 'good', Pending: 'warn', Failed: 'bad', 'Not sent': 'plain' }

/* why a row cannot be added, or '' */
function problem(row, taken) {
  if (!row.name.trim()) return 'Name is missing'
  if (!row.register.trim()) return 'Student ID is missing'
  if (!row.email.trim()) return 'Email is missing'
  if (!/^\S+@\S+\.\S+$/.test(row.email.trim())) return 'Email is not valid'
  if (taken.has(key(row))) return 'Duplicate student ID'
  return ''
}

/* the same person keeps one id across classes, so messages and records line up */
const idFor = (classes, register) => classes.flatMap((c) => c.students).find((s) => key(s) === register.trim().toLowerCase())?.id ?? uid()

const studentFields = (cls, student, accounts) => [
  { name: 'email', label: 'Email address', type: 'email', required: true, hint: 'The invitation goes to this address.', check: (v) => [...accounts.values()].some((a) => a.id !== student?.id && a.email.toLowerCase() === v.trim().toLowerCase()) && !student && 'Another student already uses this email. Use Choose existing students.' },
  { name: 'name', label: 'Full name', required: true },
  { name: 'register', label: 'Roll number', required: true, check: (v, all) => {
    if (cls.students.some((s) => s.id !== student?.id && key(s) === v.trim().toLowerCase())) return 'Another student in this class has this ID.'
    const owner = accounts.get(v.trim().toLowerCase())
    if (!owner || owner.id === student?.id) return false
    return student || owner.name.toLowerCase() !== all.name.trim().toLowerCase() ? `This ID belongs to ${owner.name}.` : false
  } },
  { name: 'regId', label: 'Registration ID' },
  { name: 'department', label: 'Department', type: 'select', options: tenant.departments.map((d) => [d, d]) },
  { name: 'programme', label: 'Programme', type: 'select', options: tenant.programmes.map((d) => [d, d]) },
  { name: 'semester', label: 'Semester', type: 'number', min: 1, max: 12, required: true },
  { name: 'phone', label: 'Phone' },
]

export default function Students({ cls }) {
  const { classes } = useData()
  const accounts = directory(classes)
  const [panel, setPanel] = useState(() => { // {type, student?, ids?}
    const add = new URLSearchParams(window.location.search).get('add')
    return ['import', 'one', 'existing'].includes(add) ? { type: add } : null
  })
  const [search, setSearch] = useState('')
  const [show, setShow] = useState('')
  const enrolled = active(cls)
  /* removed students stay on file but are only listed when asked for */
  const list = cls.students.filter((s) => `${s.name} ${s.register} ${s.regId ?? ''} ${s.email}`.toLowerCase().includes(search.toLowerCase())
    && (show ? (show === 'pending' ? pendingInvite(s) : s.status === show) : s.status !== 'removed'))
  const unsent = enrolled.filter(pendingInvite)

  const exportRows = () => [['Name', 'Roll number', 'Registration ID', 'Email', 'Department', 'Programme', 'Semester', 'Status', 'Invitation', 'Attendance %', 'Marks %'], ...list.map((s) => [s.name, s.register, s.regId ?? '', s.email, s.department, s.programme, String(s.semester ?? ''), ENROLMENT[s.status]?.[0] ?? s.status, s.invite?.status ?? '', attendance(cls, s.id).percent ?? '', total(cls, s.id) ?? ''])]
  const full = (extra) => {
    if (extra <= seatsLeft(cls)) return false
    toast(`${classTitle(cls)} has ${Math.max(0, seatsLeft(cls))} free seats. Raise the capacity in Class management first.`, 'bad')
    return true
  }
  const enrol = (rows, how) => {
    const ids = []
    const here = new Set(active(cls).map(key))
    if (full(rows.filter((r) => !here.has(key(r))).length)) return ids
    updateClass(cls.id, (c) => {
      for (const r of rows) {
        /* an existing account is enrolled as it is; its details are not overwritten by the file */
        const known = accounts.get(accountKey(r))
        const filled = known
          ? { name: known.name, register: known.register, email: known.email, department: known.department, programme: known.programme, semester: known.semester, phone: known.phone, regId: known.regId }
          : { ...r, department: r.department || c.department, programme: r.programme || c.programme, semester: r.semester || c.semester }
        const old = c.students.find((s) => key(s) === key(r))
        if (old) { Object.assign(old, known ? {} : filled, { status: 'active' }); ids.push(old.id) }
        else { const id = idFor(classes, r.register); ids.push(id); c.students.push({ phone: '', ...filled, id, status: 'active', invite: { status: 'Not sent', at: '' } }) }
      }
    }, how)
    return ids
  }
  const setStatus = (s, status, note) => !(status === 'active' && full(1)) && updateClass(cls.id, (c) => { c.students.find((x) => x.id === s.id).status = status }, `${note} ${s.name}`)
  const deactivate = async (s) => await confirm(`Deactivate ${s.name}?`, 'They leave the roster and lose access to this class until you activate them again. Records are kept.', 'Deactivate') && setStatus(s, 'inactive', 'Deactivated')
  const remove = async (s) => await confirm(`Remove ${s.name} from this class?`, 'They leave the roster. Their attendance, submissions and marks are kept in their history.', 'Remove') && setStatus(s, 'removed', 'Removed')
  const mean = (f) => { const v = average(enrolled.map(f)); return v == null ? '-' : `${v}%` }

  if (panel?.type === 'import') return <Import cls={cls} accounts={accounts} onAdd={enrol} onDone={() => setPanel(null)} />

  const requests = (cls.requests ?? []).filter((r) => r.status === 'pending')
  const decide = (r, yes) => {
    if (yes) {
      const { id, at, status, ...who } = r
      if (!enrol([who], `Approved ${r.name}`).length) return
    }
    updateClass(cls.id, (c) => { c.requests.find((x) => x.id === r.id).status = yes ? 'approved' : 'declined' }, yes ? undefined : `Declined ${r.name}`)
  }

  return (
    <>
      {requests.length > 0 && (
        <Card className="mb-3">
          <Heading>Requests to join ({requests.length})</Heading>
          {cls.prerequisites?.length > 0 && <p className={note}>They confirmed: {cls.prerequisites.join('; ')}</p>}
          <ul className="divide-y divide-night/8 text-sm">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span><span className="block font-semibold">{r.name}</span><span className="text-night/55">{r.register}, {r.email}</span></span>
                <span className="flex gap-2"><Button onClick={() => decide(r, true)}>Approve</Button><Button variant="light" onClick={() => decide(r, false)}>Decline</Button></span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="mb-3"><Stats items={[['Active students', `${enrolled.length} of ${cls.capacity}`], ['Inactive', cls.students.filter((s) => s.status === 'inactive').length], ['Pending invitations', unsent.length], ['Average attendance', mean((s) => attendance(cls, s.id).percent)], ['Average marks', mean((s) => total(cls, s.id))]]} /></div>
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Search value={search} onChange={setSearch} label="Search name or roll number" />
          <Pick label="Status" value={show} onChange={setShow} options={[['', 'All on file'], ['active', 'Active'], ['inactive', 'Inactive'], ['withdrawn', 'Transferred or withdrawn'], ['removed', 'Removed'], ['pending', 'Invitation pending']]} />
        </div>
        {unsent.length > 0 && <Button variant="light" onClick={() => setPanel({ type: 'invite', ids: unsent.map((s) => s.id) })}>Invite {unsent.length} pending</Button>}
        <Button variant="light" disabled={!list.length} onClick={() => download(`${cls.code} students.xlsx`, xlsx(exportRows()))}><Download size={15} aria-hidden /> Excel</Button>
        <Button variant="light" disabled={!list.length} onClick={() => download(`${cls.code} students.csv`, csv(exportRows()))}>CSV</Button>
        <Button variant="light" onClick={() => setPanel({ type: 'import' })}><Upload size={15} aria-hidden /> Bulk import</Button>
        <Button onClick={() => setPanel({ type: 'add' })}><Plus size={16} aria-hidden /> Add students</Button>
      </Bar>

      {panel?.type === 'add' && (
        <Panel title="Add students" onClose={() => setPanel((p) => (p?.type === 'add' ? null : p))}>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPanel({ type: 'one' })}><Plus size={16} aria-hidden /> Add one student</Button>
            <Button variant="light" onClick={() => setPanel({ type: 'existing' })}>Choose existing students</Button>
            <Button variant="light" onClick={() => setPanel({ type: 'import' })}><Upload size={16} aria-hidden /> Bulk import a file</Button>
          </div>
        </Panel>
      )}
      {(panel?.type === 'one' || panel?.type === 'edit') && (
        <FormDrawer wrap={Panel} key={panel.student?.id ?? 'new'} title={panel.student ? `Edit ${panel.student.name}` : 'Add one student'} submit={panel.student ? 'Save' : 'Enrol student'} initial={panel.student ?? { department: cls.department, programme: cls.programme, semester: cls.semester, send: true }}
          fields={panel.student ? studentFields(cls, panel.student, accounts) : [...studentFields(cls, null, accounts), { name: 'send', label: 'Email the invitation now', type: 'checkbox' }]} onClose={() => setPanel(null)}
          onSubmit={(v) => {
            if (!panel.student) {
              const { send, ...details } = v
              const ids = enrol([details], `Enrolled ${details.name}`)
              if (send && ids.length) sendInvites(cls.id, ids)
              return
            }
            /* one account: the change shows in every class they take */
            update((d) => { for (const c of d.classes) for (const s of c.students) if (s.id === panel.student.id) Object.assign(s, v) })
            toast(`Saved ${v.name}`)
          }} />
      )}
      {panel?.type === 'existing' && <Existing cls={cls} accounts={accounts} onAdd={enrol} onClose={() => setPanel(null)} />}
      {panel?.type === 'invite' && <Invite cls={cls} ids={panel.ids} onClose={() => setPanel(null)} />}
      {panel?.type === 'transfer' && <Transfer key={panel.student.id} cls={cls} student={panel.student} classes={classes} onClose={() => setPanel(null)} />}
      {panel?.type === 'report' && <Report cls={cls} student={panel.student} onClose={() => setPanel(null)} />}

      <Table
        head={['Student', 'Roll number', 'Attendance', 'Marks', 'Status', '']}
        empty={cls.students.length ? 'No students match.' : 'No students yet. Add one or import a list.'}
        rows={list.map((s) => {
          const a = attendance(cls, s.id).percent
          const t = total(cls, s.id)
          const invite = s.invite?.status ?? 'Not sent'
          const [state, tone] = ENROLMENT[s.status] ?? ENROLMENT.withdrawn
          return {
            key: s.id,
            sort: [s.name, s.register, a ?? -1, t ?? -1, s.status],
            cells: [
              <button type="button" className={`${link} !no-underline text-left`} onClick={() => setPanel({ type: 'report', student: s })}><span className="block font-semibold text-night">{s.name}</span><span className="text-xs font-normal text-night/50">{s.email}</span></button>,
              <><span className="block">{s.register}</span>{s.regId && <span className="text-xs text-night/50">{s.regId}</span>}</>,
              a == null ? '-' : `${a}%`, t ?? '-',
              <span className="flex flex-col items-start gap-1"><Chip tone={tone}>{state}</Chip>{s.status === 'active' && invite !== 'Sent' && <span className="text-xs whitespace-nowrap text-night/50">Invitation: {invite.toLowerCase()}</span>}</span>,
              <span className="flex justify-end"><ActionMenu label={`Actions for ${s.name}`} items={[
                ['View profile', () => setPanel({ type: 'report', student: s })],
                ['Edit details', () => setPanel({ type: 'edit', student: s })],
                pendingInvite(s) && [invite === 'Not sent' ? 'Send invitation' : 'Resend invitation', () => sendInvites(cls.id, [s.id])],
                s.status === 'active' && ['Transfer to another class', () => setPanel({ type: 'transfer', student: s })],
                s.status === 'active' && ['Deactivate', () => deactivate(s)],
                s.status === 'inactive' && ['Activate', () => setStatus(s, 'active', 'Activated')],
                ['withdrawn', 'removed'].includes(s.status) && ['Restore to class', () => setStatus(s, 'active', 'Restored')],
                s.status !== 'removed' && ['Remove from class', () => remove(s)],
              ]} /></span>,
            ],
          }
        })}
      />
    </>
  )
}

/* the email each student would get */
function Invite({ cls, ids, onClose }) {
  const people = cls.students.filter((s) => ids.includes(s.id))
  return (
    <Panel title="Invitation preview" onClose={onClose}>
      <p className={note}>{people.length} email{people.length > 1 && 's'} would be sent. Nothing really leaves this browser.</p>
      <div className="mt-3 rounded-3xl border border-night/10 p-4 text-sm">
        <p className={note}>To: {people[0]?.email}{people.length > 1 && ` and ${people.length - 1} more`}</p>
        <p className="mt-1 font-semibold">Subject: You are enrolled in {cls.subject} ({cls.code})</p>
        <p className="mt-3">Hello {people[0]?.name},</p>
        <p className="mt-2">You have been enrolled in {classTitle(cls)} at {tenant.name}. Sign in with your college ID to see materials, assignments and your attendance.</p>
        <p className="mt-2">Class code: <strong className="font-mono">{cls.joinCode}</strong></p>
      </div>
      <Button className="mt-4 w-full" onClick={() => { sendInvites(cls.id, ids); onClose() }}>Send {people.length} invitation{people.length > 1 && 's'}</Button>
    </Panel>
  )
}

const columns = [['name', 'Name'], ['register', 'Roll number'], ['email', 'Email'], ['regId', 'Registration ID']]

/* students who already have an account, from any of your classes */
export function Existing({ cls, accounts, onAdd, onClose }) {
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState([])
  const here = new Set(active(cls).map(key))
  const list = [...accounts.values()].filter((a) => !here.has(accountKey(a)) && `${a.name} ${a.register}`.toLowerCase().includes(search.toLowerCase()))
  const toggle = (k) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]))
  return (
    <Panel title="Choose existing students" onClose={onClose}>
      <Search value={search} onChange={setSearch} label="Search the student directory" />
      <button type="button" className={`mt-3 ${link}`} onClick={() => setChosen(list.map(accountKey))}>Select all {list.length} shown</button>
      <ul className="mt-2 max-h-80 divide-y divide-night/8 overflow-y-auto">
        {list.map((a) => (
          <li key={a.register}><label className="flex cursor-pointer gap-3 py-2.5 text-sm">
            <input type="checkbox" className="mt-1 size-4 shrink-0 accent-night" checked={chosen.includes(accountKey(a))} onChange={() => toggle(accountKey(a))} />
            <span>{a.name}<span className={`block ${note}`}>{a.register}, {a.classes.map((x) => x.cls.code).join(', ')}</span></span>
          </label></li>
        ))}
      </ul>
      {!list.length && <p className={`mt-3 ${note}`}>No other students found.</p>}
      <Button className="mt-4" disabled={!chosen.length} onClick={() => { onAdd(chosen.map((k) => accounts.get(k)), `Enrolled ${chosen.length} existing students`); onClose() }}>Enrol {chosen.length}</Button>
    </Panel>
  )
}

function Import({ cls, accounts, onAdd, onDone }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [added, setAdded] = useState(null)
  const [previewing, setPreviewing] = useState(false)

  const read = async (file) => {
    if (!file) return
    setError(''); setRows(null)
    if (!/\.(docx|xlsx|csv)$/i.test(file.name)) return setError('Choose a .docx, .xlsx or .csv file.')
    if (file.size > 5 * 1048576) return setError('This file is larger than 5 MB. Keep only the student table.')
    setBusy(true)
    try {
      const [found] = await Promise.all([readRoster(file), new Promise((r) => setTimeout(r, 600))])
      if (!found.length) setError('The table has headings but no students.')
      else setRows(found.map((r, i) => ({ ...r, row: i + 1 })))
    } catch {
      setError('No student table was found. The file needs Student Name and Student ID headings. Try the template.')
    }
    setBusy(false)
  }

  /* re-checked on every keystroke, so fixing a cell clears its error */
  const taken = new Set(active(cls).map(key))
  let room = cls.capacity - taken.size
  const emails = new Set()
  const checked = (rows ?? []).map((r) => {
    let why = problem(r, taken) || accountClash(r, accounts)
    const email = r.email.trim().toLowerCase()
    if (!why && emails.has(email)) why = 'Duplicate email'
    if (email) emails.add(email)
    if (r.register.trim()) taken.add(key(r))
    if (!why && room-- <= 0) why = 'Class is full'
    return { ...r, why, existing: !why && accounts.has(accountKey(r)) }
  })
  const good = checked.filter((r) => !r.why)
  const report = () => csv([['Row', ...columns.map(([, t]) => t), 'Result'], ...(added?.all ?? checked).map((r) => [String(r.row), r.name, r.register, r.email, r.regId ?? '', r.why || (added ? 'Imported' : 'Ready')])])
  const commit = () => {
    const ids = onAdd(good.map(({ why, row, existing, ...r }) => ({ ...r, name: r.name.trim(), register: r.register.trim(), email: r.email.trim() })), `Imported ${good.length} students`)
    setAdded({ ids, all: checked })
    setPreviewing(true)
  }

  if (added) {
    const sent = cls.students.filter((s) => added.ids.includes(s.id))
    return (
      <Card>
        <Heading>{added.ids.length} students imported</Heading>
        <ul className="divide-y divide-night/8">
          {sent.map((s) => <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span>{s.name}<span className="block text-night/50">{s.email}</span></span><Chip tone={tone[s.invite.status]}>{s.invite.status}</Chip></li>)}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {sent.some((s) => s.invite.status === 'Not sent') && <Button onClick={() => setPreviewing(true)}>Preview invitations</Button>}
          {sent.some((s) => s.invite.status === 'Failed') && <Button onClick={() => sendInvites(cls.id, sent.filter((s) => s.invite.status === 'Failed').map((s) => s.id))}>Resend failed</Button>}
          <Button variant="light" onClick={() => download(`${cls.code} import report.csv`, report())}>Download import report</Button>
          <Button variant="light" onClick={onDone}>View class list</Button>
        </div>
        {previewing && <Invite cls={cls} ids={added.ids} onClose={() => setPreviewing(false)} />}
      </Card>
    )
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2"><Heading>Bulk import</Heading><button type="button" className={link} onClick={onDone}>Cancel</button></div>
      <div className="flex flex-wrap gap-4">
        <span className={note}>Sample template:</span>
        {[['docx', 'Word'], ['xlsx', 'Excel'], ['csv', 'CSV']].map(([k, t]) => <button key={k} type="button" className={link} onClick={() => download(`Student list template.${k}`, rosterTemplate(k))}><Download size={13} className="mr-1 inline" aria-hidden />{t}</button>)}
      </div>
      <label className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-night/15 p-6 text-center text-sm focus-within:border-night hover:border-night/40">
        <Upload size={20} aria-hidden />
        <span>{busy ? 'Reading the file…' : 'Choose a .docx, .xlsx or .csv file'}</span>
        <input type="file" accept=".docx,.xlsx,.csv" className="sr-only" onChange={(e) => { read(e.target.files[0]); e.target.value = '' }} />
      </label>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-[#a4452b]">{error}</p>}
      {rows && (
        <>
          <p role="status" className="mt-4 text-sm font-semibold">{good.length} valid, {checked.length - good.length} invalid</p>
          {good.some((r) => r.existing) && <p className={note}>{good.filter((r) => r.existing).length} already have accounts. They are enrolled in this class; no second account is made.</p>}
          <div className="mt-2 max-h-96 overflow-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead><tr className="text-left text-night/50">{[...columns.map(([, t]) => t), 'Check', ''].map((t) => <th key={t} className="py-2 pr-2 font-medium">{t}</th>)}</tr></thead>
              <tbody>
                {checked.map((r) => (
                  <tr key={r.row} className={r.why ? 'bg-danger/10' : ''}>
                    {columns.map(([k, t]) => <td key={k} className="py-1 pr-2"><input aria-label={`${t}, row ${r.row}`} value={r[k] ?? ''} onChange={(e) => setRows((all) => all.map((x) => (x.row === r.row ? { ...x, [k]: e.target.value } : x)))} className="h-9 w-full rounded-xl border border-night/10 bg-white px-2.5" /></td>)}
                    <td className="py-1 pr-2">{r.why ? <Chip tone="bad">{r.why}</Chip> : <Chip tone="good">{r.existing ? 'Existing account' : 'Ready'}</Chip>}</td>
                    <td className="py-1"><button type="button" className={link} onClick={() => setRows((all) => all.filter((x) => x.row !== r.row))}>Drop</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button disabled={!good.length} onClick={commit}>Confirm import of {good.length}</Button>
            <Button variant="light" onClick={() => { download(`${cls.code} import report.csv`, report()); toast('Report downloaded') }}>Download import report</Button>
          </div>
          {checked.length > good.length && <p className={`mt-2 ${note}`}>Fix the highlighted rows to include them. Invalid rows are left out.</p>}
        </>
      )}
    </Card>
  )
}

function Transfer({ cls, student, classes, onClose }) {
  const others = classes.filter((c) => c.id !== cls.id && c.status !== 'archived')
  if (!others.length) return <Panel title="Transfer student" onClose={onClose}><p className={note}>Create another class first, then you can move students into it.</p></Panel>
  return (
    <FormDrawer wrap={Panel} title={`Transfer ${student.name}`} submit="Transfer" onClose={onClose}
      fields={[{ name: 'to', label: 'Move to', type: 'select', options: others.map(classOption), check: (v) => seatsLeft(others.find((c) => c.id === v)) < 1 && 'That class is full.' }]}
      onSubmit={async ({ to }) => await confirm(`Transfer ${student.name}?`, `They move to ${classTitle(others.find((c) => c.id === to))}. Their records in this class are kept.`, 'Transfer') && update((s) => {
        const from = s.classes.find((c) => c.id === cls.id)
        const target = s.classes.find((c) => c.id === to)
        const person = from.students.find((x) => x.id === student.id)
        person.status = 'withdrawn'
        const old = target.students.find((x) => key(x) === key(person))
        if (old) old.status = 'active'
        else target.students.push({ ...person, status: 'active' })
        const at = new Date().toISOString()
        from.log.unshift({ at, text: `Transferred ${person.name} to ${classTitle(target)}` })
        target.log.unshift({ at, text: `Received ${person.name} from ${classTitle(from)}` })
      })} />
  )
}

/* the one profile every screen opens */
export function Report({ cls, student, onClose }) {
  return <StudentProfile register={student.register} first={cls.id} onClose={onClose} />
}
