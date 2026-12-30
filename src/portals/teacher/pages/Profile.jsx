import { useState } from 'react'
import { Button, Card, Heading } from '../../../components/portal/ui'
import { Chip, FormDrawer, link, note } from '../components/kit'
import { toast } from '../services/notify'
import { update, useData } from '../services/teacherApi'
import { faculty, tenant } from '../services/tenant'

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
  const { profile, classes } = useData()
  const [panel, setPanel] = useState(null)
  return (
    <>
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

      {panel === 'contact' && <FormDrawer title="Contact details" initial={profile} onClose={() => setPanel(null)} fields={[{ name: 'phone', label: 'Phone', required: true }, { name: 'office', label: 'Office', required: true }]} onSubmit={(v) => { update((s) => { Object.assign(s.profile, v) }); toast('Profile saved') }} />}
    </>
  )
}
