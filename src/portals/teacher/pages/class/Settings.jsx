import { useState } from 'react'
import { Button, Card, Heading } from '../../../../components/portal/ui'
import { FormDrawer, link, note } from '../../components/kit'
import { download } from '../../lib/office'
import { toast } from '../../services/notify'
import { updateClass, useData } from '../../services/teacherApi'
import { classFields, saveDetails } from '../Classes'
import { group } from '../../lib/classes'
import { BANDS, bandsOf } from '../../lib/grades'

export default function Settings({ cls }) {
  const { classes, holidays } = useData()
  const [panel, setPanel] = useState(null)
  const r = cls.rules
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <Heading>Class details</Heading>
        <p className={note}>{[group(cls), cls.department, cls.academicYear, `Semester ${cls.semester}`, `${cls.capacity} seats`].join(', ')}</p>
        <Button className="mt-3" variant="light" onClick={() => setPanel('details')}>Edit details</Button>
      </Card>
      <Card>
        <Heading>Grading and limits</Heading>
        <p className={note}>Weights: assignments {r.weights.assignment}%, exams {r.weights.exam}%, attendance {r.weights.attendance}%. Grades: {bandsOf(cls).map(([g, min]) => `${g} from ${min}%`).join(', ')}, otherwise F. Pass mark {r.pass}%. Attendance needed {r.shortage}%. Files up to {cls.maxFileMB} MB, {cls.storageMB} MB in all.</p>
        <Button className="mt-3" variant="light" onClick={() => setPanel('rules')}>Change</Button>
        <Button className="mt-3 ml-2" variant="light" onClick={() => setPanel('bands')}>Grade boundaries</Button>
      </Card>
      <Card>
        <Heading>Data and lifecycle</Heading>
        <Button variant="light" onClick={() => { download(`${cls.code} backup.json`, new Blob([JSON.stringify(cls, null, 2)], { type: 'application/json' })); toast('Class data downloaded') }}>Export data</Button>
        <p className={`mt-3 ${note}`}>Publish, archive, duplicate or delete this class in <a className={link} href="/teacher/class-management">Class management</a>. Self-enrolment and join requests are in <a className={link} href={`/teacher/students?class=${cls.id}`}>Student management</a>.</p>
      </Card>

      {panel === 'details' && <FormDrawer title="Class details" initial={cls} fields={classFields(classes, cls.id)} onClose={() => setPanel(null)} onSubmit={(v) => updateClass(cls.id, (c) => saveDetails(c, v, holidays), 'Class details saved')} />}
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
