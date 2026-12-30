/* One student across all of your classes, past and present. */
import Modal from '../../../../assignments/Modal'
import { Button, Progress, ring } from '../../../../components/portal/ui'
import { classTitle } from '../../lib/classes'
import { ENROLMENT } from '../../lib/enrolment'
import { attendance, finalMark, gradeItems, gradeLetter, niceWhen, progress, riskReasons, total } from '../../lib/grades'
import { docx, download } from '../../lib/office'
import { accountKey } from '../../services/directory'
import { ACCOUNT, accountStatus, accountsOf } from '../../services/students'
import { useData } from '../../services/teacherApi'
import { Chip, link, note } from '../kit'

const Facts = ({ rows }) => <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">{rows.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[11px] text-night/50">{k}</dt><dd className="text-sm font-medium break-words">{v || '-'}</dd></div>)}</dl>

function downloads(cls, s) {
  const a = attendance(cls, s.id)
  const t = total(cls, s.id)
  const items = gradeItems(cls).map((i) => [i.title, String(finalMark(cls, i, s.id) ?? (i.submitted(s.id) ? 'Waiting' : 'Not handed in')), String(i.max)])
  const rows = [['Attendance', a.percent == null ? '-' : `${a.percent}% (${a.attended} of ${a.held})`], ['Overall', t == null ? '-' : `${t}%, grade ${gradeLetter(t, cls)}`], ['Work handed in', `${progress(cls, s.id)}%`]]
  return {
    eligible: a.percent != null && a.percent >= cls.rules.shortage && t != null && t >= cls.rules.pass,
    report: () => download(`Progress report ${s.register}.docx`, docx([{ title: 'Progress report' }, { text: `${s.name}, ${s.register}` }, { text: `${classTitle(cls)} (${cls.code})` }, { table: rows }, { table: [['Item', 'Mark', 'Out of'], ...items], header: true }])),
    certificate: () => download(`Certificate ${s.register}.docx`, docx([{ title: 'Certificate of completion', center: true }, { text: 'This is to certify that', center: true }, { text: s.name, bold: true, center: true, size: 40 }, { text: `(${s.register}) has completed ${cls.subject} (${cls.code})`, center: true }, { text: `with grade ${gradeLetter(t, cls)} on ${new Date().toLocaleDateString('en-IN')}.`, center: true }, { text: ' ' }, { text: 'Signature of faculty: ______________', center: true }])),
  }
}

export default function StudentProfile({ register, first, onClose, onEdit }) {
  const data = useData()
  const account = accountsOf(data).get(accountKey({ register }))
  if (!account) return null
  const entries = [...account.classes].sort((a, b) => (b.cls.id === first) - (a.cls.id === first))
  const join = (f) => [...new Set(entries.map(f).filter(Boolean))].join(', ')

  const [status, statusTone] = ACCOUNT[accountStatus(data, account)]

  return (
    <Modal title={account.name} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-night/55">Account: <Chip tone={statusTone}>{status}</Chip></span>
        {onEdit ? <Button variant="light" onClick={() => onEdit(account)}>Edit details</Button> : <a href="/teacher/students" className={`${link} ${ring}`}>Edit in Student management</a>}
      </div>
      <Facts rows={[['Roll number', account.register], ['Registration ID', account.regId], ['Email', account.email], ['Phone', account.phone], ['Department', account.department], ['Programme', account.programme], ['Semester', account.semester], ['Enrolled subjects', join(({ cls, record }) => record.status === 'active' && cls.subject)]]} />
      {!entries.length && <p className={`mt-4 ${note}`}>Not enrolled in any class yet.</p>}
      {entries.map(({ cls, record }) => {
        const a = attendance(cls, record.id)
        const t = total(cls, record.id)
        const done = progress(cls, record.id)
        const [state, tone] = ENROLMENT[record.status] ?? ENROLMENT.withdrawn
        const items = gradeItems(cls)
        const files = downloads(cls, record)
        return (
          <section key={cls.id} className="mt-4 rounded-2xl border border-night/8 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{classTitle(cls)}</h3><span className="flex gap-1"><Chip tone={tone}>{state}</Chip>{cls.status === 'archived' && <Chip>Archived class</Chip>}</span></div>
            <p className={note}>Attendance {a.percent == null ? '-' : `${a.percent}% (${a.attended} of ${a.held})`}. Overall {t == null ? '-' : `${t}%, grade ${gradeLetter(t, cls)}`}.</p>
            <div className="mt-2 max-w-sm"><p className="mb-1 text-xs font-medium">Academic progress: {done}% of work handed in</p><Progress value={done} label={`Progress in ${cls.subject}`} /></div>
            {record.status === 'active' && riskReasons(cls, record.id).length > 0 && <div className="mt-2 flex flex-wrap gap-1">{riskReasons(cls, record.id).map((w) => <Chip key={w} tone="bad">{w}</Chip>)}</div>}
            {[['assignment', 'Assignment submissions'], ['exam', 'Examination and quiz marks']].map(([kind, heading]) => items.some((i) => i.kind === kind) && (
              <div key={kind} className="mt-3">
                <h4 className="text-xs font-semibold text-night/55">{heading}</h4>
                <ul className="divide-y divide-night/6 text-sm">
                  {items.filter((i) => i.kind === kind).map((i) => {
                    const mark = finalMark(cls, i, record.id)
                    const at = kind === 'assignment' && cls.assignments.find((x) => x.id === i.id)?.work[record.id]?.at
                    return <li key={i.id} className="flex justify-between gap-3 py-1.5"><span>{i.title}{at && <span className="block text-xs text-night/45">Submitted {niceWhen(at)}</span>}</span><span className="shrink-0 tabular-nums">{mark != null ? `${mark} / ${i.max}` : i.submitted(record.id) ? 'Waiting for marks' : 'Not handed in'}</span></li>
                  })}
                </ul>
              </div>
            ))}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="light" onClick={files.report}>Progress report</Button>
              <Button variant="light" disabled={!files.eligible} onClick={files.certificate}>Certificate</Button>
              <a href={`/teacher/students?class=${cls.id}`} className={`${link} ${ring}`}>Open enrolments</a>
            </div>
            {!files.eligible && <p className="mt-1 text-xs text-night/45">A certificate needs {cls.rules.shortage}% attendance and a {cls.rules.pass}% overall mark.</p>}
          </section>
        )
      })}
      {entries.length > 0 && <a href={`/teacher/messages?to=${account.id}`} className={`mt-4 inline-block ${link}`}>Message {account.name}</a>}
    </Modal>
  )
}
