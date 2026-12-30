/* Create a class in four steps: details, curriculum, students, review. Nothing is saved to the portal
   until the last step; the form is kept for this tab, so a refresh does not lose it. */
import { ArrowLeft, ArrowRight, Check, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Heading, ring } from '../../../components/portal/ui'
import { uid } from '../../../content/model'
import CurriculumView from '../../../curriculum/View'
import { announce, blankDoc, copyDoc, isEmpty, normalise, publishDoc, publishProblems, reusable, saveDraft, syncModules } from '../../../curriculum/model'
import Summary from '../../../curriculum/Summary'
import CurriculumEditor from '../components/curriculum/Editor'
import { Chip, field, link, note } from '../components/kit'
import { classTitle, years } from '../lib/classes'
import { csv, download, readRoster, rosterTemplate } from '../lib/office'
import { sendInvites } from '../services/demo'
import { accountClash, accountKey, directory } from '../services/directory'
import { toast } from '../services/notify'
import { blankClass, fromTemplate, update, useData } from '../services/teacherApi'
import { faculty, tenant } from '../services/tenant'
import { Existing } from './class/Students'

const STORE = 'learnivora-new-class'
const STEPS = ['Class details', 'Curriculum', 'Students', 'Review and create']
const roman = { 'First Year': 'I', 'Second Year': 'II', 'Third Year': 'III', 'Fourth Year': 'IV' }

const fresh = () => ({
  step: 0,
  details: { subject: '', code: '', department: tenant.departments[0], programme: tenant.programmes[0], academicYear: tenant.academicYear, year: years[0], semester: '1', section: '', capacity: '60', description: '' },
  source: 'scratch', from: '', carry: false, doc: blankDoc(), publish: true,
  students: [], selfEnrol: false, approval: true, prerequisites: '', invite: true,
})
const restore = () => {
  try { const v = JSON.parse(sessionStorage.getItem(STORE)); if (v?.details && v.doc) return { ...v, doc: normalise(v.doc) } } catch { /* start again */ }
  return fresh()
}

/* "CSE III Year – Section A" */
const className = (d) => `${d.programme.replace(/^\S+\s+/, '') || d.programme} ${roman[d.year] ? `${roman[d.year]} Year` : d.year} – Section ${d.section.trim()}`

function detailErrors(d, classes) {
  const e = {}
  for (const k of ['subject', 'code', 'academicYear', 'section']) if (!d[k].trim()) e[k] = 'This is needed.'
  if (!(Number(d.semester) >= 1 && Number(d.semester) <= 12)) e.semester = 'Enter a number from 1 to 12.'
  if (!(Number.isInteger(Number(d.capacity)) && Number(d.capacity) >= 1 && Number(d.capacity) <= 500)) e.capacity = 'Enter a number from 1 to 500.'
  if (!e.code && !e.section && classes.some((c) => c.code.toLowerCase() === d.code.trim().toLowerCase() && c.section.toLowerCase() === d.section.trim().toLowerCase() && c.year === d.year && String(c.semester) === String(d.semester) && c.programme === d.programme && c.academicYear === d.academicYear.trim()))
    e.code = 'You already have this subject for this section.'
  return e
}

export default function CreateClass() {
  const { classes } = useData()
  const [form, setForm] = useState(restore)
  const [touched, setTouched] = useState({})
  const { step, details, doc, students } = form
  const patch = (p) => setForm((f) => ({ ...f, ...p }))
  const setDoc = (change) => setForm((f) => { const next = structuredClone(f.doc); change(next); return { ...f, doc: next } })
  useEffect(() => { try { sessionStorage.setItem(STORE, JSON.stringify(form)) } catch { /* lasts until a refresh */ } }, [form])

  const errors = detailErrors(details, classes)
  const problems = form.publish ? publishProblems(doc, details.programme) : []
  const over = students.length - Number(details.capacity)
  const stepOk = [!Object.keys(errors).length, !problems.length, over <= 0 && !errors.capacity, true]
  const reach = (n) => stepOk.slice(0, n).every(Boolean)
  const go = (n) => { patch({ step: n }); window.scrollTo(0, 0) }
  const prerequisites = form.prerequisites.split('\n').map((x) => x.trim()).filter(Boolean)

  const leave = () => { sessionStorage.removeItem(STORE); window.location.href = '/teacher/classes' }

  const create = (status) => {
    const { subject, code, academicYear, section, semester, capacity, ...rest } = details
    const cls = blankClass({ ...rest, campus: tenant.campuses[0], subject: subject.trim(), name: className(details), code: code.trim(), academicYear: academicYear.trim(), section: section.trim(), semester: String(Number(semester)), capacity: Number(capacity), expected: Number(capacity) }, classes.length)
    const source = classes.find((c) => c.id === form.from)
    if (form.source === 'reuse' && form.carry && source) fromTemplate(cls, source)
    delete cls.curriculum
    Object.assign(cls, { status, selfEnrol: form.selfEnrol, approval: form.selfEnrol && form.approval, prerequisites, requests: [] })
    const sendNow = status === 'published' && form.invite
    cls.students = students.map((s) => ({ ...s, status: 'active', invite: { status: 'Not sent', at: '' } }))
    if (!isEmpty(doc)) {
      if (form.publish) {
        publishDoc(cls, doc)
        if (status === 'published') announce(cls, faculty.name)
      } else saveDraft(cls, doc)
      syncModules(cls, doc)
    }
    cls.log = [{ at: new Date().toISOString(), text: 'Class created' }]
    update((s) => { s.classes.push(cls) })
    if (sendNow && cls.students.length) sendInvites(cls.id, cls.students.map((s) => s.id))
    toast(`${classTitle(cls)} created${status === 'published' ? ' and published' : ' as a draft'}`)
    sessionStorage.removeItem(STORE)
    window.location.href = `/teacher/class?id=${cls.id}&tab=overview`
  }

  const input = (name, label, props = {}, options) => {
    const bad = (touched[name] || (name === 'code' && details.code)) && errors[name]
    const common = { id: `c-${name}`, value: details[name], 'aria-invalid': Boolean(bad), className: field, onBlur: () => setTouched((t) => ({ ...t, [name]: true })), onChange: (e) => patch({ details: { ...details, [name]: e.target.value } }) }
    return (
      <div>
        <label htmlFor={common.id} className="text-sm font-medium">{label}</label>
        {options ? <select {...common}>{options.map((v) => <option key={v}>{v}</option>)}</select> : <input {...common} {...props} />}
        {bad && <p className="mt-1 text-xs font-medium text-[#a4452b]">{bad}</p>}
      </div>
    )
  }

  const reuseFrom = classes.filter(reusable)
  const sources = [['scratch', 'Create from scratch', 'Type objectives, CLOs, mappings, units, plan and assessments.'], ['upload', 'Upload existing documents', 'Several PDF, DOCX or XLSX files. You can still add details by hand.'], ['reuse', 'Reuse an earlier class', 'Copy a curriculum and edit it for this session.']]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => { window.location.href = '/teacher/classes' }} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> My classes</button>
        <button type="button" onClick={leave} className={link}>Discard</button>
      </div>
      <Card>
        <ol className="flex gap-1.5 overflow-x-auto">
          {STEPS.map((name, n) => (
            <li key={name} className="shrink-0 grow">
              <button type="button" disabled={!reach(n)} aria-current={n === step ? 'step' : undefined} onClick={() => go(n)} className={`flex w-full items-center gap-2 rounded-full border border-night/10 px-3 py-2 text-sm whitespace-nowrap disabled:opacity-40 aria-[current=step]:border-night aria-[current=step]:bg-night aria-[current=step]:text-ink ${ring}`}>
                <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${n < step && stepOk[n] ? 'bg-mint text-night' : 'bg-night/8'}`}>{n < step && stepOk[n] ? <Check size={12} aria-label="Complete" /> : n + 1}</span>{name}
              </button>
            </li>
          ))}
        </ol>
      </Card>

      {step === 0 && (
        <Card>
          <Heading>Class details</Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            {input('subject', 'Subject / class name', { placeholder: 'For example: Data Structures' })}
            {input('code', 'Course code', { placeholder: 'For example: CS501' })}
            {input('department', 'Department', {}, tenant.departments)}
            {input('programme', 'Programme', {}, tenant.programmes)}
            {input('academicYear', 'Academic year')}
            {input('year', 'Year', {}, years)}
            {input('semester', 'Semester', { type: 'number', min: 1, max: 12 })}
            {input('section', 'Section', { placeholder: 'For example: A' })}
            {input('capacity', 'Maximum student capacity', { type: 'number', min: 1, max: 500 })}
            {input('description', 'Description (optional)')}
          </div>
        </Card>
      )}

      {step === 1 && (
        <>
          <Card>
            <Heading>How do you want to set up the curriculum?</Heading>
            <div role="group" aria-label="Curriculum source" className="grid gap-2 sm:grid-cols-3">
              {sources.map(([key, title, text]) => (
                <button key={key} type="button" aria-pressed={form.source === key} onClick={() => patch({ source: key })} className={`rounded-2xl border border-night/12 p-3 text-left aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>
                  <span className="block text-sm font-semibold">{title}</span><span className="block text-xs opacity-65">{text}</span>
                </button>
              ))}
            </div>
            {form.source === 'reuse' && (reuseFrom.length ? (
              <div className="mt-3 space-y-3">
                <label className="block text-sm font-medium">Copy from
                  <select value={form.from} className={field} onChange={(e) => { const c = classes.find((x) => x.id === e.target.value); patch({ from: e.target.value, doc: c ? copyDoc(reusable(c), `${classTitle(c)}, ${c.academicYear}`) : blankDoc() }) }}>
                    <option value="">Choose a class</option>
                    {reuseFrom.map((c) => <option key={c.id} value={c.id}>{classTitle(c)}, {c.academicYear}{c.status === 'archived' ? ' (archived)' : ''}</option>)}
                  </select>
                </label>
                {form.from && <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={form.carry} onChange={(e) => patch({ carry: e.target.checked })} />Also copy its course materials, assignments and quizzes as unpublished drafts</label>}
              </div>
            ) : <p className={`mt-3 ${note}`}>None of your classes has a curriculum to copy yet.</p>)}
          </Card>
          {(form.source !== 'reuse' || form.from) && <CurriculumEditor key={form.source === 'upload' ? 'upload' : 'typed'} doc={doc} set={setDoc} cls={details} uploadFirst={form.source === 'upload'} fileStatus={() => ['warn', form.publish ? 'Visible once published' : 'Draft, not visible']} />}
          <Card>
            <div role="group" aria-label="Curriculum state" className="flex flex-wrap items-center gap-2">
              <span className="mr-2 text-sm font-medium">Save curriculum as</span>
              <Button variant={form.publish ? 'dark' : 'light'} aria-pressed={form.publish} onClick={() => patch({ publish: true })}>Published</Button>
              <Button variant={form.publish ? 'light' : 'dark'} aria-pressed={!form.publish} onClick={() => patch({ publish: false })}>Draft</Button>
            </div>
            <p className={`mt-2 ${note}`}>{form.publish ? 'Enrolled students see it once the class is open to them.' : 'Only you see a draft. Publish it later from the class.'}</p>
            {problems.length > 0 && <ul role="status" className="mt-2 list-disc pl-5 text-sm text-[#a4452b]">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          </Card>
        </>
      )}

      {step === 2 && <Enrolment form={form} patch={patch} classes={classes} over={over} capacityError={errors.capacity} />}

      {step === 3 && (
        <>
          <Card>
            <Edit title="Class details" onClick={() => go(0)} />
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {[['Subject / class name', details.subject], ['Course code', details.code], ['Department', details.department], ['Programme', details.programme], ['Academic year', details.academicYear], ['Year', details.year], ['Semester', details.semester], ['Section', details.section], ['Capacity', details.capacity], ...(details.description ? [['Description', details.description]] : [])].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-night/6 pb-1.5"><dt className="text-night/55">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
            </dl>
          </Card>
          <Card>
            <Edit title="Students and enrolment" onClick={() => go(2)} />
            <p className="text-sm">{students.length} of {details.capacity} seats filled. Self-enrolment {form.selfEnrol ? (form.approval ? 'on, you approve each request' : 'on, students join straight away') : 'off'}.</p>
            {prerequisites.length > 0 && <p className="mt-1 text-sm">Prerequisites: {prerequisites.join('; ')}</p>}
            {students.length > 0
              ? <ul className="mt-3 max-h-72 divide-y divide-night/8 overflow-y-auto text-sm">{students.map((s) => <li key={s.id} className="flex flex-wrap justify-between gap-x-4 py-2"><span className="font-medium">{s.name}</span><span className="text-night/55">{s.register}, {s.email}</span></li>)}</ul>
              : <p className={`mt-2 ${note}`}>No students yet. You can add them after creating the class.</p>}
          </Card>
          <Card>
            <Edit title="Curriculum" onClick={() => go(1)} />
            {isEmpty(doc) ? <p className={note}>Nothing entered. You can add it later from the class.</p> : <p className="text-sm"><Chip tone={form.publish ? 'good' : 'warn'}>{form.publish ? 'Publishes on create' : 'Draft'}</Chip>{doc.reusedFrom && <span className="ml-2 text-night/55">Reused from {doc.reusedFrom}</span>}</p>}
          </Card>
          {!isEmpty(doc) && (
            <>
              <CurriculumView cls={details} doc={doc} />
              <Card><Heading>OBE summary</Heading><Summary cls={details} doc={doc} state={form.publish ? 'To be published' : 'Draft'} /></Card>
            </>
          )}
        </>
      )}

      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="light" disabled={step === 0} onClick={() => go(step - 1)}><ArrowLeft size={15} aria-hidden /> Back</Button>
        {step < 3
          ? <Button disabled={!stepOk[step]} onClick={() => go(step + 1)}>Next: {STEPS[step + 1]} <ArrowRight size={15} aria-hidden /></Button>
          : <div className="flex flex-wrap gap-2">
              <Button variant="light" disabled={!reach(3)} onClick={() => create('draft')}>Create as draft</Button>
              <Button disabled={!reach(3)} onClick={() => create('published')}>Create and publish to students</Button>
            </div>}
      </div>
    </div>
  )
}

const Edit = ({ title, onClick }) => <div className="flex items-baseline justify-between gap-3"><Heading>{title}</Heading><button type="button" className={link} onClick={onClick}>Edit</button></div>

const blankStudent = { name: '', register: '', email: '' }

function Enrolment({ form, patch, classes, over, capacityError }) {
  const { details, students } = form
  const accounts = directory(classes)
  const [panel, setPanel] = useState('')
  const [one, setOne] = useState(blankStudent)
  const [report, setReport] = useState(null) // { added, rejected: [[row, reason]] } or { error }
  const room = Number(details.capacity) - students.length

  const why = (row, list) => {
    if (!row.name.trim()) return 'Name is missing'
    if (!row.register.trim()) return 'Roll number is missing'
    if (!/^\S+@\S+\.\S+$/.test(row.email.trim())) return 'Email is not valid'
    if (list.some((s) => accountKey(s) === accountKey(row))) return 'Already on the list'
    if (list.some((s) => s.email.toLowerCase() === row.email.trim().toLowerCase())) return 'Email is already on the list'
    return accountClash(row, accounts)
  }
  /* an existing account is enrolled as it is, keeping one id across classes */
  const record = (row) => {
    const known = accounts.get(accountKey(row))
    const base = known ?? row
    return {
      id: known?.id ?? uid(), name: base.name.trim(), register: base.register.trim(), email: base.email.trim(), phone: base.phone ?? '', regId: base.regId ?? '',
      department: base.department || details.department, programme: base.programme || details.programme, semester: base.semester || Number(details.semester),
    }
  }
  const addMany = (rows) => {
    const list = [...students]
    const rejected = []
    rows.forEach((row, i) => {
      const reason = why(row, list) || (list.length >= Number(details.capacity) && 'Class is full')
      if (reason) rejected.push([i + 1, row.name || row.register || 'Empty row', reason])
      else list.push(record(row))
    })
    patch({ students: list })
    return { added: list.length - students.length, rejected }
  }
  const importFile = async (file) => {
    if (!file) return
    setReport(null)
    if (!/\.(csv|xlsx|docx)$/i.test(file.name) || file.size > 5 * 1048576) return setReport({ error: 'Choose a CSV, XLSX or DOCX file up to 5 MB.' })
    try {
      const rows = await readRoster(file)
      setReport(rows.length ? addMany(rows) : { error: 'The table has headings but no students.' })
    } catch {
      setReport({ error: 'No student table was found. The file needs Student Name and Roll Number headings.' })
    }
  }
  const oneError = one.name && one.register && one.email ? why(one, students) : ''
  const canAdd = one.name.trim() && one.register.trim() && one.email.trim() && !oneError && room > 0

  return (
    <>
      <Card>
        <Heading>Enrolment settings</Heading>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Enrolment capacity
            <input type="number" min="1" max="500" value={details.capacity} aria-invalid={Boolean(capacityError) || over > 0} onChange={(e) => patch({ details: { ...details, capacity: e.target.value } })} className={field} />
            {(capacityError || over > 0) && <span className="mt-1 block text-xs font-medium text-[#a4452b]">{capacityError || `${students.length} students are already on the list.`}</span>}
          </label>
          <label className="block text-sm font-medium">Prerequisites (optional)
            <textarea rows={3} value={form.prerequisites} placeholder="One per line, e.g. Programming in C (CS101)" onChange={(e) => patch({ prerequisites: e.target.value })} className={`${field} !h-auto py-3`} />
          </label>
        </div>
        <div className="mt-3 space-y-2 text-sm">
          <label className="flex items-center gap-3"><input type="checkbox" className="size-4 accent-night" checked={form.selfEnrol} onChange={(e) => patch({ selfEnrol: e.target.checked })} />Allow self-enrolment with a class code (shown after the class is created)</label>
          {form.selfEnrol && <label className="ml-7 flex items-center gap-3"><input type="checkbox" className="size-4 accent-night" checked={form.approval} onChange={(e) => patch({ approval: e.target.checked })} />I approve each request before the student joins</label>}
          <label className="flex items-center gap-3"><input type="checkbox" className="size-4 accent-night" checked={form.invite} onChange={(e) => patch({ invite: e.target.checked })} />Email invitations when the class is published (simulated)</label>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading>Students ({students.length} of {details.capacity})</Heading>
          <div className="flex flex-wrap gap-2">
            <Button variant="light" onClick={() => setPanel('existing')}>Choose existing students</Button>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-night/12 bg-white px-5 text-sm font-medium focus-within:border-night hover:border-night/35">
              <Upload size={15} aria-hidden /> Import CSV or Excel
              <input type="file" accept=".csv,.xlsx,.docx" aria-label="Import student file" className="sr-only" onChange={(e) => { importFile(e.target.files[0]); e.target.value = '' }} />
            </label>
          </div>
        </div>
        <p className={`mb-3 ${note}`}>Template: <button type="button" className={link} onClick={() => download('Student list template.xlsx', rosterTemplate('xlsx'))}>Excel</button>{' '}<button type="button" className={link} onClick={() => download('Student list template.csv', rosterTemplate('csv'))}>CSV</button></p>

        {panel === 'existing' && <Existing cls={{ students: students.map((s) => ({ ...s, status: 'active' })) }} accounts={accounts} onClose={() => setPanel('')} onAdd={(rows) => setReport(addMany(rows))} />}

        <form className="grid gap-2 sm:grid-cols-[1fr_10rem_1fr_auto]" onSubmit={(e) => { e.preventDefault(); if (!canAdd) return; addMany([one]); setOne(blankStudent) }}>
          {[['name', 'Full name'], ['register', 'Roll number'], ['email', 'Email']].map(([k, label]) => <input key={k} aria-label={label} placeholder={label} type={k === 'email' ? 'email' : 'text'} value={one[k]} onChange={(e) => setOne({ ...one, [k]: e.target.value })} className={`${field} !mt-0`} />)}
          <Button type="submit" className="!h-11" disabled={!canAdd}>Add</Button>
        </form>
        {(oneError || room <= 0) && <p className="mt-1 text-xs font-medium text-[#a4452b]">{oneError || 'The class is full. Raise the capacity to add more.'}</p>}

        {report && (
          <div role="status" className="mt-3 rounded-2xl bg-night/4 p-3 text-sm">
            {report.error ? <p className="font-medium text-[#a4452b]">{report.error}</p> : <p className="font-medium">{report.added} added{report.rejected.length > 0 && `, ${report.rejected.length} left out`}</p>}
            {report.rejected?.slice(0, 8).map(([n, who, reason]) => <p key={n} className="text-night/65">Row {n}, {who}: {reason}</p>)}
            {report.rejected?.length > 0 && <button type="button" className={link} onClick={() => download('Rows left out.csv', csv([['Row', 'Student', 'Reason'], ...report.rejected.map(([n, w, r]) => [String(n), w, r])]))}>Download the list</button>}
          </div>
        )}

        {students.length > 0 ? (
          <ul className="mt-3 max-h-80 divide-y divide-night/8 overflow-y-auto text-sm">
            {students.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0"><span className="block font-medium">{s.name}</span><span className="block truncate text-night/55">{s.register}, {s.email}</span></span>
                <button type="button" className={link} aria-label={`Remove ${s.name}`} onClick={() => patch({ students: students.filter((x) => x.id !== s.id) })}>Remove</button>
              </li>
            ))}
          </ul>
        ) : <p className={`mt-3 ${note}`}>No students added yet.</p>}
      </Card>
    </>
  )
}
