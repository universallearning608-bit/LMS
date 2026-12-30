import { classTitle } from '../lib/classes'
import { Button, Card, Heading } from '../../../components/portal/ui'
import { note } from '../components/kit'
import { csv, download } from '../lib/office'
import { confirm, toast } from '../services/notify'
import { resetData, useData } from '../services/teacherApi'
import { faculty, tenant } from '../services/tenant'
import { Preferences } from './Profile'

export default function SettingsPage() {
  const { classes } = useData()
  const reset = async () => {
    if (!(await confirm('Reset the demo data?', 'Every class, mark and message you added in this browser is removed and the sample data returns.', 'Reset'))) return
    resetData()
    toast('Sample data restored')
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <Heading>Institution</Heading>
        <div className="flex items-center gap-4">
          {tenant.logo ? <img src={tenant.logo} alt="" className="size-14 object-contain" /> : <span aria-hidden className="grid size-14 place-items-center rounded-2xl font-display font-bold text-night" style={{ background: tenant.colour }}>{tenant.initials}</span>}
          <div><p className="font-semibold">{tenant.name}</p><p className={note}>Academic year {tenant.academicYear}</p></div>
        </div>
        <p className={`mt-3 ${note}`}>{tenant.departments.join(', ')}</p>
        <p className={`mt-2 ${note}`}>Name, logo and colour come from your college's configuration. Your college admin changes them.</p>
      </Card>
      <Preferences />
      <Card>
        <Heading>Account</Heading>
        <p className="text-sm">{faculty.email}</p>
        <p className={`mt-1 ${note}`}>Password and sign-in are managed by your college account. Sign-in is not connected in this demo.</p>
        <a href="/login" className="mt-3 inline-block"><Button tabIndex={-1} variant="light">Sign out</Button></a>
      </Card>
      <Card>
        <Heading>Your data</Heading>
        <p className={note}>This demo keeps everything in your browser.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="light" onClick={() => { download('My classes.csv', csv([['Class', 'Subject code', 'Programme', 'Academic year', 'Semester', 'Status'], ...classes.map((c) => [classTitle(c), c.code, c.programme, c.academicYear, String(c.semester), c.status])])); toast('List downloaded') }}>Export class list</Button>
          <Button variant="light" onClick={reset}>Reset demo data</Button>
        </div>
      </Card>
    </div>
  )
}
