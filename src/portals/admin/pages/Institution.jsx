import { Archive, Pencil, Plus, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Heading, Tabs } from '../../../components/portal/ui'
import { FormDrawer } from '../../teacher/components/kit'
import { niceDate } from '../../teacher/lib/grades'
import { confirm } from '../../teacher/services/notify'
import { uid } from '../../teacher/services/teacherApi'
import { DataTable, Facts, Intro, options, Panel, Spacer, Status, Toolbar } from '../components/kit'
import { act, useAdmin, useCan, useInstitution } from '../services/store'

export function Profile() {
  const s = useAdmin()
  const can = useCan('institution')
  const [edit, setEdit] = useState(false)
  const p = s.profile
  const fields = [
    { name: 'name', label: 'Institution name', required: true }, { name: 'type', label: 'Institution type', type: 'select', options: [['college', 'College or university'], ['school', 'School']] },
    { name: 'code', label: 'Institution code', required: true }, { name: 'affiliation', label: 'Affiliation or board' }, { name: 'established', label: 'Established (year)', type: 'number', min: 1800, max: 2027 },
    { name: 'principal', label: 'Head of institution', required: true }, { name: 'email', label: 'Office email', type: 'email', required: true }, { name: 'phone', label: 'Phone' }, { name: 'website', label: 'Website', type: 'url' }, { name: 'address', label: 'Address', type: 'textarea' },
  ]
  return (
    <>
      <Card>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <Heading>{p.name}</Heading>
          <Button disabled={!can} onClick={() => setEdit(true)}><Pencil size={15} aria-hidden />Edit profile</Button>
        </div>
        <Facts items={[['Type', p.type === 'school' ? 'School' : 'College or university'], ['Code', p.code], ['Affiliation or board', p.affiliation], ['Established', p.established], ['Head of institution', p.principal], ['Office email', p.email], ['Phone', p.phone], ['Website', p.website], ['Address', p.address]]} />
      </Card>
      <Intro>Choosing School switches the structure screens to grades, sections and terms.</Intro>
      {edit && <FormDrawer title="Edit institution profile" fields={fields} initial={p} onClose={() => setEdit(false)} onSubmit={(v) => act('Updated institution profile', v.name, 'Institution', (d) => { d.profile = v })} />}
    </>
  )
}

/* One list of records that can be added, edited, archived and restored. `path` says where it lives. */
function Records({ title, noun, path, fields, columns, can }) {
  const s = useAdmin()
  const [form, setForm] = useState(null)
  const [view, setView] = useState('open')
  const read = (d) => path.reduce((o, k) => o[k], d)
  const all = read(s)
  const rows = all.filter((r) => (view === 'archived') === (r.status === 'archived'))
  const toggle = async (row) => {
    const back = row.status === 'archived'
    if (!back && !(await confirm(`Archive ${row.name}?`, 'It is hidden from new set-up. Existing records keep it, and you can restore it.', 'Archive'))) return
    act(back ? `Restored ${noun}` : `Archived ${noun}`, row.name, 'Structure', (d) => { const x = read(d).find((r) => r.id === row.id); x.status = back ? 'active' : 'archived' })
  }
  const save = (values) => act(form.id ? `Updated ${noun}` : `Added ${noun}`, values.name, 'Structure', (d) => {
    const list = read(d)
    if (form.id) Object.assign(list.find((r) => r.id === form.id), values)
    else list.push({ id: uid(), status: 'active', ...values })
  })
  const unique = (field) => (v) => (all.some((r) => r.id !== form?.id && String(r[field]).toLowerCase() === v.trim().toLowerCase()) ? 'This already exists.' : '')
  return (
    <section>
      <Toolbar>
        <h2 className="font-display text-lg font-semibold">{title}</h2><Spacer />
        <Tabs label={`${title} view`} value={view} onChange={setView} options={[['open', 'Current'], ['archived', 'Archived']]} />
        <Button disabled={!can} onClick={() => setForm({})}><Plus size={15} aria-hidden />Add {noun}</Button>
      </Toolbar>
      <div className="mt-3">
        <DataTable rows={rows} empty={view === 'archived' ? 'Nothing is archived.' : `Add the first ${noun}.`} columns={[...columns, ['Status', (r) => <Status value={r.status} />], ['Actions', (r) => (
          <span className="flex gap-1">
            <Button variant="light" className="!size-9 !px-0" aria-label={`Edit ${r.name}`} disabled={!can} onClick={() => setForm(r)}><Pencil size={14} aria-hidden /></Button>
            <Button variant="light" className="!size-9 !px-0" aria-label={`${r.status === 'archived' ? 'Restore' : 'Archive'} ${r.name}`} disabled={!can} onClick={() => toggle(r)}>{r.status === 'archived' ? <RotateCcw size={14} aria-hidden /> : <Archive size={14} aria-hidden />}</Button>
          </span>
        )]]} />
      </div>
      {form && <FormDrawer title={form.id ? `Edit ${noun}` : `Add ${noun}`} fields={fields.map((f) => (f.unique ? { ...f, check: unique(f.name) } : f))} initial={form} onSubmit={save} onClose={() => setForm(null)} />}
    </section>
  )
}

const dates = [{ name: 'start', label: 'Starts', type: 'date', required: true }, { name: 'end', label: 'Ends', type: 'date', required: true, check: (v, all) => (v && v <= all.start ? 'Must be after the start date.' : '') }]
const period = [['Starts', (r) => niceDate(r.start), (r) => r.start], ['Ends', (r) => niceDate(r.end), (r) => r.end]]

export function Years() {
  const s = useAdmin()
  const can = useCan('institution')
  const school = s.profile.type === 'school'
  const yearField = { name: 'year', label: 'Academic year', type: 'select', options: s.years.map((y) => [y.name, y.name]) }
  return (
    <>
      <Records title="Academic years" noun="academic year" path={['years']} can={can} fields={[{ name: 'name', label: 'Name, such as 2027-28', required: true, unique: true }, ...dates]} columns={[['Year', (r) => <b className="font-medium">{r.name}</b>, (r) => r.name], ...period]} />
      <Records title={school ? 'Terms' : 'Semesters'} noun={school ? 'term' : 'semester'} path={school ? ['school', 'terms'] : ['terms']} can={can} fields={[{ name: 'name', label: 'Name', required: true, unique: true }, yearField, ...dates]} columns={[['Name', (r) => <b className="font-medium">{r.name}</b>, (r) => r.name], ['Academic year', (r) => r.year], ...period]} />
    </>
  )
}

export function Departments() {
  const s = useAdmin()
  const can = useCan('institution')
  const { classes, students } = useInstitution()
  const [tab, setTab] = useState('departments')
  if (s.profile.type === 'school') {
    return <Records title="Grades and sections" noun="grade" path={['school', 'grades']} can={can} fields={[{ name: 'name', label: 'Grade name', required: true, unique: true }, { name: 'sections', label: 'Sections, separated by commas', required: true }]} columns={[['Grade', (r) => <b className="font-medium">{r.name}</b>, (r) => r.name], ['Sections', (r) => r.sections]]} />
  }
  const depts = s.departments.map((d) => d.name)
  return (
    <>
      <Tabs label="Departments or programmes" value={tab} onChange={setTab} options={[['departments', 'Departments'], ['programmes', 'Programmes and degrees']]} />
      {tab === 'departments'
        ? <Records title="Departments" noun="department" path={['departments']} can={can}
            fields={[{ name: 'name', label: 'Department name', required: true, unique: true }, { name: 'code', label: 'Code', required: true, unique: true }, { name: 'head', label: 'Department head', type: 'select', options: [['', 'Not assigned'], ...s.educators.map((e) => [e.id, e.name])] }]}
            columns={[['Department', (r) => <b className="font-medium">{r.name}</b>, (r) => r.name], ['Code', (r) => r.code], ['Head', (r) => s.educators.find((e) => e.id === r.head)?.name ?? 'Not assigned'], ['Educators', (r) => s.educators.filter((e) => e.department === r.name).length], ['Classes', (r) => classes.filter((c) => c.department === r.name && c.status !== 'archived').length], ['Students', (r) => students.filter((x) => x.department === r.name).length]]} />
        : <Records title="Programmes" noun="programme" path={['programmes']} can={can}
            fields={[{ name: 'name', label: 'Programme name', required: true, unique: true }, { name: 'degree', label: 'Degree', required: true }, { name: 'department', label: 'Department', type: 'select', options: options(depts) }, { name: 'semesters', label: 'Semesters', type: 'number', min: 1, max: 12, required: true }]}
            columns={[['Programme', (r) => <b className="font-medium">{r.name}</b>, (r) => r.name], ['Degree', (r) => r.degree], ['Department', (r) => r.department, (r) => r.department], ['Semesters', (r) => r.semesters], ['Students', (r) => students.filter((x) => x.programme === r.name).length]]} />}
    </>
  )
}

export function Structure() {
  const s = useAdmin()
  const can = useCan('institution')
  const { classes } = useInstitution()
  const school = s.profile.type === 'school'
  const depts = s.departments.filter((d) => d.status !== 'archived')
  return (
    <>
      <Intro>{school ? 'Grades, sections, terms and subjects of the school.' : 'How departments, programmes, degrees, semesters and subjects fit together.'} Educators create classes inside this structure.</Intro>
      <div className="grid gap-4 md:grid-cols-2">
        {school
          ? s.school.grades.filter((g) => g.status !== 'archived').map((g) => (
              <Panel key={g.id} title={g.name} href="/admin/departments" link="Manage"><p className="text-sm text-night/65">Sections: {g.sections}</p></Panel>
            ))
          : depts.map((d) => (
              <Panel key={d.id} title={d.name} href="/admin/departments" link="Manage">
                <ul className="space-y-2 text-sm">{s.programmes.filter((p) => p.department === d.name && p.status !== 'archived').map((p) => (
                  <li key={p.id} className="flex justify-between gap-3 rounded-2xl bg-night/[0.04] px-3 py-2"><span className="font-medium">{p.name}</span><span className="text-night/55">{p.degree}, {p.semesters} semesters, {classes.filter((c) => c.programme === p.name && c.status !== 'archived').length} classes</span></li>
                ))}{!s.programmes.some((p) => p.department === d.name && p.status !== 'archived') && <li className="text-night/50">No programmes yet.</li>}</ul>
              </Panel>
            ))}
      </div>
      <Records title="Subjects" noun="subject" path={school ? ['school', 'subjects'] : ['subjects']} can={can}
        fields={[{ name: 'code', label: 'Subject code', required: true, unique: true }, { name: 'name', label: 'Subject name', required: true }, ...(school ? [] : [{ name: 'department', label: 'Department', type: 'select', options: options(depts.map((d) => d.name)) }])]}
        columns={[['Code', (r) => r.code, (r) => r.code], ['Subject', (r) => <b className="font-medium">{r.name}</b>, (r) => r.name], ...(school ? [] : [['Department', (r) => r.department, (r) => r.department]])]} />
    </>
  )
}
