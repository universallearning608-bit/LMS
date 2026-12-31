import { useState } from 'react'
import { Button, Card, Heading } from '../../../components/portal/ui'
import { FormDrawer, note } from '../../teacher/components/kit'
import { confirm, toast } from '../../teacher/services/notify'
import { Avatar, Facts } from '../components/kit'
import { act, ROLES, update, useAdmin } from '../services/store'

export function MyProfile() {
  const s = useAdmin()
  const [edit, setEdit] = useState(false)
  return (
    <Card className="max-w-2xl">
      <div className="mb-4 flex flex-wrap items-center gap-4"><Avatar name={s.me.name} size="size-16" /><div className="grow"><h2 className="font-display text-xl font-semibold">{s.me.name}</h2><p className={note}>{ROLES.admin[0]}</p></div><Button onClick={() => setEdit(true)}>Edit profile</Button></div>
      <Facts items={[['Job title', s.me.title], ['Email', s.me.email], ['Phone', s.me.phone], ['Institution', s.profile.name]]} />
      {edit && <FormDrawer title="Edit my profile" initial={s.me} onClose={() => setEdit(false)} onSubmit={(v) => act('Updated own profile', v.name, 'Account', (d) => { d.me = { ...d.me, ...v } }, 'Profile saved')} fields={[{ name: 'name', label: 'Full name', required: true }, { name: 'title', label: 'Job title', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'phone', label: 'Phone' }]} />}
    </Card>
  )
}

export function Settings() {
  const s = useAdmin()
  const reset = async () => {
    if (!(await confirm('Reset the admin sample data?', 'Educators, structure, announcements and settings you changed in the admin portal go back to the sample. Educator-portal classes are not touched.', 'Reset'))) return
    localStorage.removeItem('learnivora-admin-v1')
    window.location.reload()
  }
  return (
    <div className="max-w-2xl space-y-4">
      <Card>
        <Heading>Preferences</Heading>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={s.me.alerts} onChange={(e) => { update((d) => { d.me.alerts = e.target.checked }); toast('Preference saved') }} />Tell me about important events (simulated)</label>
      </Card>
      <Card><Heading>Password and sign-in</Heading><p className={note}>Sign-in is not connected in this prototype, so there is no password to change.</p></Card>
      <Card><Heading>Prototype data</Heading><p className={`${note} mb-3`}>Everything you change here is saved in this browser only.</p><Button variant="light" onClick={reset}>Reset admin sample data</Button></Card>
    </div>
  )
}
