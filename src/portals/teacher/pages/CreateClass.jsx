/* Create a class in three steps: details, curriculum, review. Nothing is saved to the portal until the
   last step; the form is kept for this tab, so a refresh does not lose it. Students are added
   afterwards, in Student management. */
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Heading, ring } from '../../../components/portal/ui'
import CurriculumView from '../../../curriculum/View'
import { announce, blankDoc, copyDoc, isEmpty, normalise, publishDoc, publishProblems, reusable, saveDraft, syncModules } from '../../../curriculum/model'
import Summary from '../../../curriculum/Summary'
import CurriculumEditor from '../components/curriculum/Editor'
import { Chip, field, link, note } from '../components/kit'
import { classTitle, years } from '../lib/classes'
import { toast } from '../services/notify'
import { blankClass, fromTemplate, update, useData } from '../services/teacherApi'
import { faculty, tenant } from '../services/tenant'
import { days } from '../components/sessionForm'
import { syncWeekly } from '../components/weeklyTimetable'
import { educatorOptions } from './Classes'

const STORE = 'learnivora-new-class'
const STEPS = ['Class details', 'Curriculum', 'Review and create']
const roman = { 'First Year': 'I', 'Second Year': 'II', 'Third Year': 'III', 'Fourth Year': 'IV' }

const fresh = () => ({
  step: 0,
  details: { subject: '', code: '', department: tenant.departments[0], programme: tenant.programmes[0], academicYear: tenant.academicYear, year: years[0], semester: '1', section: '', capacity: '60', description: '', name: '', classroom: '', educatorId: faculty.id, days: [], period: tenant.periods[0][0] },
  source: 'scratch', from: '', carry: false, doc: blankDoc(), publish: true,
})
const restore = () => {
  try { const v = JSON.parse(sessionStorage.getItem(STORE)); if (v?.details && v.doc) return { ...v, step: Math.min(v.step, 2), details: { ...fresh().details, ...v.details }, doc: normalise(v.doc) } } catch { /* start again */ }
  return fresh()
}

/* "CSE III Year – Section A" */
const className = (d) => `${d.programme.replace(/^\S+\s+/, '') || d.programme} ${roman[d.year] ? `${roman[d.year]} Year` : d.year} – Section ${d.section.trim()}`

function detailErrors(d, classes) {
  const e = {}
  if (d.days.length && !d.classroom.trim()) e.classroom = 'Name the room for these periods.'
  const busy = classes.find((c) => c.status !== 'archived' && c.weekly?.some((s) => s.start === d.period && d.days.includes(s.day)))
  if (busy) e.period = `${classTitle(busy)} already meets then.`
  for (const k of ['subject', 'code', 'academicYear', 'section']) if (!d[k].trim()) e[k] = 'This is needed.'
  if (!(Number(d.semester) >= 1 && Number(d.semester) <= 12)) e.semester = 'Enter a number from 1 to 12.'
  if (!(Number.isInteger(Number(d.capacity)) && Number(d.capacity) >= 1 && Number(d.capacity) <= 500)) e.capacity = 'Enter a number from 1 to 500.'
  if (!e.code && !e.section && classes.some((c) => c.code.toLowerCase() === d.code.trim().toLowerCase() && c.section.toLowerCase() === d.section.trim().toLowerCase() && c.year === d.year && String(c.semester) === String(d.semester) && c.programme === d.programme && c.academicYear === d.academicYear.trim()))
    e.code = 'You already have this subject for this section.'
  return e
}

export default function CreateClass() {
  const { classes, holidays } = useData()
  const [form, setForm] = useState(restore)
  const [touched, setTouched] = useState({})
  const [saving, setSaving] = useState(false)
  const { step, details, doc } = form
  const patch = (p) => setForm((f) => ({ ...f, ...p }))
  const setDoc = (change) => setForm((f) => { const next = structuredClone(f.doc); change(next); return { ...f, doc: next } })
  useEffect(() => { try { sessionStorage.setItem(STORE, JSON.stringify(form)) } catch { /* lasts until a refresh */ } }, [form])

  const errors = detailErrors(details, classes)
  const problems = form.publish ? publishProblems(doc, details.programme) : []
  const stepOk = [!Object.keys(errors).length, !problems.length, true]
  const reach = (n) => stepOk.slice(0, n).every(Boolean)
  const go = (n) => { patch({ step: n }); window.scrollTo(0, 0) }

  const leave = () => { sessionStorage.removeItem(STORE); window.location.href = '/teacher/classes' }

  const create = async (status) => {
    if (saving) return
    const { subject, code, academicYear, section, semester, capacity, name, classroom, days: taught, period, ...rest } = details
    const cls = blankClass({ ...rest, campus: tenant.campuses[0], subject: subject.trim(), name: name.trim() || className(details), code: code.trim(), academicYear: academicYear.trim(), section: section.trim(), semester: String(Number(semester)), capacity: Number(capacity), expected: Number(capacity), classroom: classroom.trim() }, classes.length)
    const source = classes.find((c) => c.id === form.from)
    if (form.source === 'reuse' && form.carry && source) fromTemplate(cls, source)
    delete cls.curriculum
    Object.assign(cls, { status, requests: [] })
    if (taught.length) {
      const [start, end] = tenant.periods.find((p) => p[0] === period)
      cls.weekly = days.filter((d) => taught.includes(d)).map((day) => ({ day, start, end, type: 'Lecture', delivery: 'In-person', room: classroom.trim(), link: '' }))
      syncWeekly(cls, holidays)
    }
    if (!isEmpty(doc)) {
      if (form.publish) {
        publishDoc(cls, doc)
        if (status === 'published') announce(cls, faculty.name)
      } else saveDraft(cls, doc)
      syncModules(cls, doc)
    }
    cls.log = [{ at: new Date().toISOString(), text: 'Class created' }]
    setSaving(true)
    const saved = await update((s) => { s.classes.push(cls) })
    setSaving(false)
    if (!saved) return // the form is still filled in, to try again
    toast(`${classTitle(cls)} created${status === 'published' ? ' and published' : ' as a draft'}`)
    sessionStorage.removeItem(STORE)
    window.location.href = `/teacher/class-management?created=${cls.id}`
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
            {input('subject', 'Subject', { placeholder: 'For example: Data Structures' })}
            {input('name', 'Class name (optional)', { placeholder: details.section.trim() ? className(details) : 'Made from programme, year and section' })}
            {input('code', 'Course code', { placeholder: 'For example: CS501' })}
            {input('department', 'Department', {}, tenant.departments)}
            {input('programme', 'Programme', {}, tenant.programmes)}
            {input('academicYear', 'Academic year')}
            {input('year', 'Year', {}, years)}
            {input('semester', 'Semester', { type: 'number', min: 1, max: 12 })}
            {input('section', 'Section', { placeholder: 'For example: A' })}
            {input('capacity', 'Maximum student capacity', { type: 'number', min: 1, max: 500 })}
            {input('description', 'Description (optional)')}
            <div>
              <label htmlFor="c-educator" className="text-sm font-medium">Assigned educator</label>
              <select id="c-educator" className={field} value={details.educatorId} onChange={(e) => patch({ details: { ...details, educatorId: e.target.value } })}>{educatorOptions.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
            </div>
          </div>
          <h3 className="mt-5 mb-2 text-sm font-semibold">Schedule and classroom (optional)</h3>
          <fieldset>
            <legend className="text-sm font-medium">Teaching days</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">{days.map((d) => (
              <label key={d} className="flex cursor-pointer items-center gap-2 rounded-full border border-night/12 px-3 py-2 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink">
                <input type="checkbox" className="size-3.5 accent-mint" checked={details.days.includes(d)} onChange={(e) => patch({ details: { ...details, days: e.target.checked ? [...details.days, d] : details.days.filter((x) => x !== d) } })} />{d}
              </label>
            ))}</div>
          </fieldset>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-period" className="text-sm font-medium">Period</label>
              <select id="c-period" className={field} value={details.period} aria-invalid={Boolean(errors.period)} onChange={(e) => patch({ details: { ...details, period: e.target.value } })}>{tenant.periods.map(([a, b]) => <option key={a} value={a}>{a} to {b}</option>)}</select>
              {errors.period && <p className="mt-1 text-xs font-medium text-[#a4452b]">{errors.period}</p>}
            </div>
            <div>
              {input('classroom', 'Classroom', { placeholder: 'For example: LH-204' })}
              {errors.classroom && !touched.classroom && <p className="mt-1 text-xs font-medium text-[#a4452b]">{errors.classroom}</p>}
            </div>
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

      {step === 2 && (
        <>
          <Card>
            <Edit title="Class details" onClick={() => go(0)} />
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {[['Class name', details.name.trim() || className(details)], ['Subject', details.subject], ['Course code', details.code], ['Department', details.department], ['Programme', details.programme], ['Academic year', details.academicYear], ['Year', details.year], ['Semester', details.semester], ['Section', details.section], ['Capacity', details.capacity], ['Assigned educator', educatorOptions.find(([id]) => id === details.educatorId)?.[1]], ['Schedule', details.days.length ? `${days.filter((d) => details.days.includes(d)).join(', ')} ${details.period}` : 'Not set yet'], ['Classroom', details.classroom || 'Not set yet'], ...(details.description ? [['Description', details.description]] : [])].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-night/6 pb-1.5"><dt className="text-night/55">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
            </dl>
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
        {step < 2
          ? <Button disabled={!stepOk[step]} onClick={() => go(step + 1)}>Next: {STEPS[step + 1]} <ArrowRight size={15} aria-hidden /></Button>
          : <div className="flex flex-wrap gap-2">
              <Button variant="light" disabled={saving || !reach(2)} onClick={() => create('draft')}>Create as draft</Button>
              <Button disabled={saving || !reach(2)} onClick={() => create('published')}>{saving ? 'Saving…' : 'Create and publish'}</Button>
            </div>}
      </div>
    </div>
  )
}

const Edit = ({ title, onClick }) => <div className="flex items-baseline justify-between gap-3"><Heading>{title}</Heading><button type="button" className={link} onClick={onClick}>Edit</button></div>
