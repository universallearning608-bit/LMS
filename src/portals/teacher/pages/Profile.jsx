import { useState } from 'react'
import { Button, Card, Heading, Tabs } from '../../../components/portal/ui'
import { Chip, FormDrawer, Table, link, note } from '../components/kit'
import { niceDate, today } from '../lib/grades'
import { toast } from '../services/notify'
import { uid, update, useData } from '../services/teacherApi'
import { faculty, tenant } from '../services/tenant'
import MyAttendance from './MyAttendance'
import { days, sessionName, shift } from '../components/sessionForm'
import { group } from '../lib/classes'

export const prefs = [['submissions', 'Work waiting to be marked'], ['queries', 'Student questions and messages'], ['attendance', 'Students who need support'], ['digest', 'A weekly email summary']]

export function Preferences() {
  const { profile } = useData()
  return (
    <Card>
      <Heading>Notification preferences</Heading>
      {prefs.map(([k, text]) => (
        <label key={k} className="flex items-center gap-3 py-2 text-sm">
          <input type="checkbox" className="size-4 accent-night" checked={profile.prefs[k]} onChange={() => { update((s) => { s.profile.prefs[k] = !s.profile.prefs[k] }); toast('Preference saved') }} />{text}
        </label>
      ))}
    </Card>
  )
}

export default function Profile() {
  const { profile, classes, leaves } = useData()
  const [tab, setTab] = useState('info')
  const [panel, setPanel] = useState(null)
  const monday = shift(today(), -((new Date().getDay() + 6) % 7))
  const week = classes.filter((c) => c.status !== 'archived').flatMap((c) => c.sessions.filter((s) => s.status !== 'cancelled').map((s) => ({ ...s, cls: c })))

  return (
    <>
      <div className="mb-4"><Tabs label="Profile" value={tab} onChange={setTab} options={[['info', 'Profile'], ['attendance', 'My attendance'], ['leave', 'Leave requests'], ['timetable', 'My timetable'], ['notify', 'Notifications']]} /></div>
      {tab === 'info' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <Heading>Personal information</Heading>
            <dl className="space-y-2 text-sm">
              {[['Name', faculty.name], ['Designation', faculty.designation], ['Employee ID', faculty.employeeId], ['Email', faculty.email], ['Phone', profile.phone], ['Office', profile.office], ['Institution', tenant.name]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-night/55">{k}</dt><dd className="text-right">{v}</dd></div>)}
            </dl>
            <Button className="mt-4" variant="light" onClick={() => setPanel('contact')}>Edit contact details</Button>
          </Card>
          <Card>
            <Heading>Department and subjects</Heading>
            <p className="text-sm font-medium">{faculty.department}</p>
            <ul className="mt-3 flex flex-wrap gap-2">{[...new Set([...faculty.subjects, ...classes.map((c) => c.subject)])].map((s) => <li key={s}><Chip>{s}</Chip></li>)}</ul>
            <p className={`mt-3 ${note}`}>Your college admin assigns subjects.</p>
            <a className={`mt-3 inline-block ${link}`} href="/teacher/settings">Account settings</a>
          </Card>
        </div>
      )}
      {tab === 'attendance' && <MyAttendance />}
      {tab === 'leave' && (
        <>
          <div className="mb-4 flex justify-end"><Button onClick={() => setPanel('leave')}>Request leave</Button></div>
          <Table head={['From', 'To', 'Type', 'Reason', 'Status', '']} empty="No leave requests." rows={leaves.map((l) => ({
            key: l.id,
            cells: [niceDate(l.from), niceDate(l.to), l.type, l.reason, <Chip tone="warn">{l.status}</Chip>, <button type="button" className={link} onClick={() => { update((s) => { s.leaves = s.leaves.filter((x) => x.id !== l.id) }); toast('Request withdrawn') }}>Withdraw</button>],
          }))} />
        </>
      )}
      {tab === 'timetable' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {days.map((d, i) => {
            const on = week.filter((s) => s.date === shift(monday, i)).sort((a, b) => a.start.localeCompare(b.start))
            return (
              <Card key={d}><Heading>{d}</Heading>
                <ul className="text-sm">{on.map((s) => <li key={s.cls.id + s.id} className="py-1"><strong>{s.start}</strong> {group(s.cls)} {s.cls.subject}, {sessionName(s)}, {s.room || s.delivery}</li>)}</ul>
                {!on.length && <p className={note}>Free</p>}
              </Card>
            )
          })}
        </div>
      )}
      {tab === 'notify' && <Preferences />}

      {panel === 'contact' && <FormDrawer title="Contact details" initial={profile} onClose={() => setPanel(null)} fields={[{ name: 'phone', label: 'Phone', required: true }, { name: 'office', label: 'Office', required: true }]} onSubmit={(v) => { update((s) => { Object.assign(s.profile, v) }); toast('Profile saved') }} />}
      {panel === 'leave' && <FormDrawer title="Request leave" submit="Send for approval" initial={{ from: today(), to: today() }} onClose={() => setPanel(null)}
        fields={[
          { name: 'type', label: 'Type', type: 'select', options: ['Casual', 'Medical', 'Earned', 'On duty'].map((v) => [v, v]) },
          { name: 'from', label: 'From', type: 'date', required: true },
          { name: 'to', label: 'To', type: 'date', required: true, check: (v, all) => v && v < all.from && 'This is before the start date.' },
          { name: 'reason', label: 'Reason', type: 'textarea', required: true },
        ]}
        onSubmit={(v) => { update((s) => { s.leaves.unshift({ ...v, id: uid(), status: 'Waiting for approval' }) }); toast('Leave request sent (simulated)') }} />}
    </>
  )
}
