import { useState } from 'react'
import { Button, Card, Heading } from '../../../components/portal/ui'
import { Chip, FormDrawer, Table, note } from '../components/kit'
import { niceDate, today } from '../lib/grades'
import { csv, download } from '../lib/office'
import { update, useData } from '../services/teacherApi'

const time = () => new Date().toTimeString().slice(0, 5)

export default function MyAttendance() {
  const { me } = useData()
  const [asking, setAsking] = useState(false)
  const now = me[today()]
  const rows = Object.entries(me).sort(([a], [b]) => b.localeCompare(a))
  const stamp = (key) => update((s) => { s.me[today()] = { status: 'Waiting for approval', ...s.me[today()], [key]: time() } })

  return (
    <div className="space-y-4">
      <Card>
        <Heading>Today, {niceDate(today())}</Heading>
        <p className={note}>{now?.in ? `Checked in at ${now.in}${now.out ? `, out at ${now.out}` : ''}.` : 'You have not checked in.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={Boolean(now?.in)} onClick={() => stamp('in')}>Check in</Button>
          <Button variant="light" disabled={!now?.in || Boolean(now?.out)} onClick={() => stamp('out')}>Check out</Button>
          <Button variant="light" onClick={() => setAsking(true)}>Leave or correction</Button>
        </div>
        <p className="mt-3 text-xs text-night/45">Your college admin approves these records before they go to payroll.</p>
      </Card>
      <Table head={['Date', 'In', 'Out', 'Note', 'Status']} empty="No records yet." rows={rows.map(([date, r]) => ({ key: date, cells: [niceDate(date), r.in ?? '-', r.out ?? '-', r.note ?? '', <Chip tone="warn">{r.status}</Chip>] }))} />
      {rows.length > 0 && <Button variant="light" onClick={() => download('My attendance.csv', csv([['Date', 'In', 'Out', 'Note', 'Status'], ...rows.map(([d, r]) => [d, r.in, r.out, r.note, r.status])]))}>Download CSV</Button>}
      {asking && (
        <FormDrawer title="Leave or correction" submit="Send for approval" onClose={() => setAsking(false)}
          fields={[{ name: 'date', label: 'Date', type: 'date', required: true }, { name: 'kind', label: 'Request', type: 'select', options: [['Leave', 'Leave'], ['On duty', 'On duty'], ['Correction', 'Correct my times']] }, { name: 'reason', label: 'Reason', type: 'textarea', required: true }]}
          onSubmit={(v) => update((s) => { s.me[v.date] = { ...s.me[v.date], note: `${v.kind}: ${v.reason}`, status: 'Waiting for approval' } })} />
      )}
    </div>
  )
}
