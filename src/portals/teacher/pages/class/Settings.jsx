import { useState } from 'react'
import { Button, Card, Heading } from '../../../../components/portal/ui'
import { FormDrawer, link, note } from '../../components/kit'
import { download } from '../../lib/office'
import { confirm, toast } from '../../services/notify'
import { blankClass, fromTemplate, joinCode, update, updateClass, useData } from '../../services/teacherApi'
import { classFields } from '../Classes'
import { classTitle, group } from '../../lib/classes'
import { BANDS, bandsOf } from '../../lib/grades'
import { archive, askArchive, hasRecords, restore } from '../../lib/enrolment'

export default function Settings({ cls }) {
  const { classes } = useData()
  const [panel, setPanel] = useState(null)
  const r = cls.rules
  const status = (s, text) => updateClass(cls.id, (c) => { c.status = s }, text)

  const duplicate = () => {
    const copy = fromTemplate(blankClass(Object.fromEntries(classFields(classes, cls.id).filter((f) => f.type !== 'heading').map((f) => [f.name, cls[f.name]])), classes.length), cls)
    copy.name = `${cls.name} (copy)`
    update((s) => { s.classes.push(copy) })
    window.location.href = `/teacher/class?id=${copy.id}&tab=settings`
  }
  const remove = async () => {
    if (!(await confirm(`Delete ${classTitle(cls)}?`, `${cls.name}: students, marks and attendance are removed for good.`, 'Delete class'))) return
    window.location.href = '/teacher/classes'
    update((s) => { s.classes = s.classes.filter((c) => c.id !== cls.id) })
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <Heading>Class details</Heading>
        <p className={note}>{[group(cls), cls.department, cls.academicYear, `Semester ${cls.semester}`, `${cls.capacity} seats`].join(', ')}</p>
        <Button className="mt-3" variant="light" onClick={() => setPanel('details')}>Edit details</Button>
      </Card>
      <Card>
        <Heading>Self-enrolment</Heading>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={cls.selfEnrol} onChange={() => updateClass(cls.id, (c) => { c.selfEnrol = !c.selfEnrol }, `Self-enrolment ${cls.selfEnrol ? 'off' : 'on'}`)} />Students can join with a class code</label>
        {cls.selfEnrol && <label className="mt-2 flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={Boolean(cls.approval)} onChange={() => updateClass(cls.id, (c) => { c.approval = !c.approval }, `Approval ${cls.approval ? 'off' : 'on'}`)} />I approve each request</label>}
        <p className={`mt-3 ${note}`}>Prerequisites: {cls.prerequisites?.join('; ') || 'none'} <button type="button" className={`ml-2 ${link}`} onClick={() => setPanel('prerequisites')}>Edit</button></p>
        {cls.selfEnrol && <p className="mt-3 text-sm">Code <strong className="font-mono text-lg">{cls.joinCode}</strong> <button type="button" className={`ml-3 ${link}`} onClick={() => updateClass(cls.id, (c) => { c.joinCode = joinCode() }, 'Class code changed')}>New code</button></p>}
      </Card>
      <Card>
        <Heading>Grading and limits</Heading>
        <p className={note}>Weights: assignments {r.weights.assignment}%, exams {r.weights.exam}%, attendance {r.weights.attendance}%. Grades: {bandsOf(cls).map(([g, min]) => `${g} from ${min}%`).join(', ')}, otherwise F. Pass mark {r.pass}%. Attendance needed {r.shortage}%. Files up to {cls.maxFileMB} MB, {cls.storageMB} MB in all.</p>
        <Button className="mt-3" variant="light" onClick={() => setPanel('rules')}>Change</Button>
        <Button className="mt-3 ml-2" variant="light" onClick={() => setPanel('bands')}>Grade boundaries</Button>
      </Card>
      <Card>
        <Heading>Manage</Heading>
        <div className="flex flex-wrap gap-2">
          {cls.status === 'published' && <Button variant="light" onClick={() => status('draft', 'Class unpublished')}>Unpublish</Button>}
          {cls.status === 'archived'
            ? <Button variant="light" onClick={() => updateClass(cls.id, restore, 'Class restored')}>Restore</Button>
            : <Button variant="light" onClick={async () => await askArchive(cls) && updateClass(cls.id, archive, 'Class archived')}>Archive</Button>}
          <Button variant="light" onClick={duplicate}>Duplicate</Button>
          <Button variant="light" onClick={() => { download(`${cls.code} backup.json`, new Blob([JSON.stringify(cls, null, 2)], { type: 'application/json' })); toast('Class data downloaded') }}>Export data</Button>
          {!hasRecords(cls) && <Button variant="light" onClick={remove}>Delete class</Button>}
        </div>
        {hasRecords(cls) && <p className={`mt-3 ${note}`}>This class has academic records, so it can be archived but not deleted.</p>}
      </Card>

      {panel === 'details' && <FormDrawer title="Class details" initial={cls} fields={classFields(classes, cls.id)} onClose={() => setPanel(null)} onSubmit={(v) => updateClass(cls.id, (c) => Object.assign(c, v), 'Class details saved')} />}
      {panel === 'prerequisites' && <FormDrawer title="Prerequisites" initial={{ text: (cls.prerequisites ?? []).join('\n') }} fields={[{ name: 'text', label: 'One per line', type: 'textarea' }]} onClose={() => setPanel(null)} onSubmit={({ text }) => updateClass(cls.id, (c) => { c.prerequisites = text.split('\n').map((x) => x.trim()).filter(Boolean) }, 'Prerequisites saved')} />}
      {panel === 'bands' && (
        <FormDrawer title="Grade boundaries" onClose={() => setPanel(null)}
          initial={Object.fromEntries(bandsOf(cls))}
          fields={BANDS.map(([g], i) => ({ name: g, label: `Lowest percentage for ${g}`, type: 'number', min: 0, max: 100, required: true, check: (v, all) => i > 0 && Number(v) >= Number(all[BANDS[i - 1][0]]) && `Must be below ${BANDS[i - 1][0]}.` }))}
          onSubmit={(v) => updateClass(cls.id, (c) => { c.rules.bands = BANDS.map(([g]) => [g, v[g]]) }, 'Grade boundaries saved')} />
      )}
      {panel === 'rules' && (
        <FormDrawer title="Grading and limits" onClose={() => setPanel(null)}
          initial={{ ...r.weights, pass: r.pass, shortage: r.shortage, maxFileMB: cls.maxFileMB, storageMB: cls.storageMB }}
          fields={[
            { name: 'assignment', label: 'Assignments weight %', type: 'number', min: 0, max: 100, required: true },
            { name: 'exam', label: 'Exams weight %', type: 'number', min: 0, max: 100, required: true },
            { name: 'attendance', label: 'Attendance weight %', type: 'number', min: 0, max: 100, required: true, check: (v, a) => Number(a.assignment) + Number(a.exam) + Number(v) !== 100 && 'The three weights must add up to 100.' },
            { name: 'pass', label: 'Pass mark %', type: 'number', min: 0, max: 100, required: true },
            { name: 'shortage', label: 'Attendance needed %', type: 'number', min: 0, max: 100, required: true },
            { name: 'maxFileMB', label: 'Largest file (MB)', type: 'number', min: 1, max: 200, required: true },
            { name: 'storageMB', label: 'Class storage (MB)', type: 'number', min: 10, max: 5000, required: true },
          ]}
          onSubmit={({ assignment, exam, attendance, pass, shortage, ...limits }) => updateClass(cls.id, (c) => { c.rules = { ...c.rules, pass, shortage, weights: { assignment, exam, attendance } }; Object.assign(c, limits) }, 'Grading and limits saved')} />
      )}
    </div>
  )
}
