import { ArrowLeft, Download, FileUp } from 'lucide-react'
import { useState } from 'react'
import { Button, Card } from '../../../components/portal/ui'
import { Chip, field, link, Stats } from '../../teacher/components/kit'
import { csv, download, parseCsv, sheetGrids, xlsx } from '../../teacher/lib/office'
import { toast } from '../../teacher/services/notify'
import { uid } from '../../teacher/services/teacherApi'
import { DataTable, Spacer, Toolbar } from '../components/kit'
import { act, useAdmin } from '../services/store'

const COLUMNS = [['name', 'Full name', /name/, true], ['employeeId', 'Employee ID', /emp.*(id|no|code)|staff ?id/, true], ['email', 'Email', /mail/, true], ['phone', 'Phone', /phone|mobile/], ['department', 'Department', /depart/, true], ['designation', 'Designation', /desig|title/, true], ['employment', 'Employment type', /employment|type/], ['joined', 'Joining date (YYYY-MM-DD)', /join/, true]]
const HEAD = COLUMNS.map((c) => c[1])
const TEMPLATE = [HEAD, ['Dr. Leela Varma', 'SC-F-0301', 'leela.varma@shibhicollege.edu', '9800000001', 'Computer Science', 'Assistant Professor', 'Full time', '2026-12-01'], ['Mr. Joseph Paul', 'SC-F-0302', 'joseph.paul@shibhicollege.edu', '9800000002', 'Mathematics', 'Lecturer', 'Contract', '2026-12-15']]
/* two good rows and three with the usual mistakes */
const DEMO = [...TEMPLATE, ['Ms. Ritu Anand', 'SC-F-0142', 'ritu.anand@shibhicollege.edu', '9800000003', 'Computer Science', 'Lecturer', 'Full time', '2026-12-20'], ['Dr. Mohan Lal', 'SC-F-0303', 'arjun.nair@shibhicollege.edu', '', 'Physics', 'Professor', 'Full time', '2026-12-20'], ['', 'SC-F-0304', 'not-an-email', '', 'Mathematics', 'Lecturer', '', '20/12/2026']]

/* Excel keeps dates as a day count */
const isoDate = (v) => (/^\d{5}(\.\d+)?$/.test(v) ? new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000).toISOString().slice(0, 10) : v)

function check(rows, map, s) {
  const departments = new Map(s.departments.filter((d) => d.status === 'active').map((d) => [d.name.toLowerCase(), d.name]))
  const seen = { email: new Set(s.educators.map((e) => e.email.toLowerCase())), employeeId: new Set(s.educators.map((e) => e.employeeId.toLowerCase())) }
  return rows.map((cells, i) => {
    const v = Object.fromEntries(COLUMNS.map(([key]) => [key, map[key] === '' ? '' : String(cells[map[key]] ?? '').trim()]))
    v.joined = isoDate(v.joined)
    const errors = COLUMNS.filter(([key, , , need]) => need && !v[key]).map(([, label]) => `${label} is missing`)
    if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) errors.push('Email is not valid')
    if (v.department && !departments.has(v.department.toLowerCase())) errors.push(`No department called ${v.department}`)
    else v.department = departments.get(v.department.toLowerCase()) ?? ''
    if (v.joined && (!/^\d{4}-\d{2}-\d{2}$/.test(v.joined) || Number.isNaN(Date.parse(v.joined)))) errors.push('Joining date must be YYYY-MM-DD')
    for (const [key, label] of [['email', 'email'], ['employeeId', 'employee ID']]) {
      const k = v[key].toLowerCase()
      if (!k) continue
      if (seen[key].has(k)) errors.push(`Duplicate ${label}`)
      seen[key].add(k)
    }
    return { id: i, line: i + 2, ...v, errors }
  })
}

export default function ImportEducators({ onClose }) {
  const s = useAdmin()
  const [file, setFile] = useState(null) // {name, head, rows}
  const [map, setMap] = useState({})
  const [step, setStep] = useState('upload')
  const [problem, setProblem] = useState('')
  const [result, setResult] = useState(null)

  const take = (name, grid) => {
    const rows = grid.filter((r) => r.some(Boolean))
    if (rows.length < 2) return setProblem('The file needs a heading row and at least one educator.')
    if (rows.length > 501) return setProblem('Import up to 500 educators at a time.')
    const head = rows[0].map((h) => String(h ?? '').trim())
    setMap(Object.fromEntries(COLUMNS.map(([key, label, re]) => { const exact = head.findIndex((h) => h.toLowerCase() === label.toLowerCase()); const near = exact >= 0 ? exact : head.findIndex((h) => re.test(h.toLowerCase())); return [key, near < 0 ? '' : near] })))
    setFile({ name, head, rows: rows.slice(1) })
    setProblem('')
    setStep('map')
  }
  const upload = async (f) => {
    if (!f) return
    const type = f.name.toLowerCase().split('.').pop()
    if (!['csv', 'xlsx'].includes(type)) return setProblem('Choose a .csv or .xlsx file. Save older .xls files as .xlsx first.')
    if (f.size > 2 * 1048576) return setProblem('The file must be 2 MB or less.')
    try {
      take(f.name, type === 'csv' ? parseCsv(await f.text()) : (await sheetGrids(await f.arrayBuffer()))[0])
    } catch { setProblem('That file could not be read. Download the template and try again.') }
  }
  const records = file ? check(file.rows, map, s) : []
  const good = records.filter((r) => !r.errors.length)
  const bad = records.filter((r) => r.errors.length)
  const unmapped = COLUMNS.filter(([key, , , need]) => need && map[key] === '')

  const commit = () => {
    act('Imported educators', `${good.length} from ${file.name}`, 'Educator', (d) => {
      d.educators.unshift(...good.map(({ id, line, errors, ...v }) => ({ ...v, id: `f-${uid()}`, employment: v.employment || 'Full time', role: 'Educator', status: 'invited', photo: '' })))
      d.imports.unshift({ id: uid(), at: new Date().toISOString(), file: file.name, added: good.length, failed: bad.length })
    }, `${good.length} educators imported. Invitations are simulated: no email is sent.`)
    setResult({ good, bad })
    setStep('done')
  }
  const report = () => { download('educator import errors.csv', csv([['Row', ...HEAD, 'Problems'], ...result.bad.map((r) => [r.line, ...COLUMNS.map(([k]) => r[k]), r.errors.join('; ')])])); toast('Error report downloaded') }
  const columns = [['Row', (r) => r.line], ['Full name', (r) => r.name || '-'], ['Employee ID', (r) => r.employeeId || '-'], ['Email', (r) => r.email || '-'], ['Department', (r) => r.department || '-'], ['Result', (r) => (r.errors.length ? <span className="text-[#a4452b]">{r.errors.join('; ')}</span> : <Chip tone="good">Ready</Chip>)]]
  const steps = [['upload', 'Upload'], ['map', 'Map columns'], ['review', 'Review'], ['done', 'Result']]

  return (
    <>
      <button type="button" onClick={onClose} className={`${link} inline-flex items-center gap-1.5`}><ArrowLeft size={15} aria-hidden />Educator directory</button>
      <ol className="flex flex-wrap gap-2 text-sm">{steps.map(([k, text], i) => <li key={k} aria-current={step === k ? 'step' : undefined} className="rounded-full border border-night/10 bg-white px-4 py-1.5 text-night/55 aria-[current=step]:bg-night aria-[current=step]:text-ink">{i + 1}. {text}</li>)}</ol>
      {step === 'upload' && <Card className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-night/15 px-5 py-10 text-center text-sm focus-within:border-night">
          <FileUp size={26} aria-hidden /><span className="font-semibold">Choose a CSV or Excel file</span><span className="text-night/55">Up to 500 rows, 2 MB</span>
          <input type="file" accept=".csv,.xlsx" className="sr-only" onChange={(e) => upload(e.target.files[0])} />
        </label>
        {problem && <p role="alert" className="text-sm font-medium text-[#a4452b]">{problem}</p>}
        <Toolbar>
          <Button variant="light" onClick={() => download('educator template.csv', csv(TEMPLATE))}><Download size={15} aria-hidden />CSV template</Button>
          <Button variant="light" onClick={() => download('educator template.xlsx', xlsx(TEMPLATE))}><Download size={15} aria-hidden />Excel template</Button>
          <Spacer /><Button variant="mint" onClick={() => take('sample with errors.csv', DEMO)}>Try with sample data</Button>
        </Toolbar>
      </Card>}
      {step === 'map' && <Card className="space-y-4">
        <p className="text-sm text-night/60">{file.name}: {file.rows.length} rows. Match each field to a column in your file.</p>
        <div className="grid gap-3 sm:grid-cols-2">{COLUMNS.map(([key, label, , need]) => (
          <label key={key} className="text-sm font-medium">{label}{need && ' (required)'}
            <select className={field} value={map[key]} onChange={(e) => setMap({ ...map, [key]: e.target.value === '' ? '' : Number(e.target.value) })}><option value="">Not in my file</option>{file.head.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}</select>
          </label>
        ))}</div>
        {unmapped.length > 0 && <p className="text-sm text-[#a4452b]">Map these first: {unmapped.map((c) => c[1]).join(', ')}.</p>}
        <Toolbar><Button variant="light" onClick={() => setStep('upload')}>Back</Button><Spacer /><Button disabled={unmapped.length > 0} onClick={() => setStep('review')}>Validate records</Button></Toolbar>
      </Card>}
      {step === 'review' && <>
        <Stats items={[['Rows read', records.length], ['Valid', good.length], ['Invalid', bad.length], ['Departments', new Set(good.map((r) => r.department)).size]]} />
        <DataTable rows={records} columns={columns} />
        <Toolbar><Button variant="light" onClick={() => setStep('map')}>Back</Button><Spacer /><Button disabled={!good.length} onClick={commit}>Import {good.length} valid record{good.length === 1 ? '' : 's'}</Button></Toolbar>
      </>}
      {step === 'done' && <>
        <Stats items={[['Imported', result.good.length], ['Failed', result.bad.length]]} />
        <h2 className="font-display text-lg font-semibold">Successful records</h2>
        <DataTable rows={result.good} empty="Nothing was imported." columns={columns.slice(0, 5)} />
        {result.bad.length > 0 && <><h2 className="font-display text-lg font-semibold">Failed records</h2><DataTable rows={result.bad} columns={columns} /></>}
        <Toolbar>{result.bad.length > 0 && <Button variant="light" onClick={report}><Download size={15} aria-hidden />Error report</Button>}<Spacer /><Button onClick={onClose}>Open the directory</Button></Toolbar>
      </>}
    </>
  )
}
