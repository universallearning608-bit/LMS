/* One class: take attendance, look up records, or read the reports. */
import { useState } from 'react'
import { Tabs } from '../../../../components/portal/ui'
import Records from '../../components/attendance/Records'
import Reports from '../../components/attendance/Reports'
import Take from '../../components/attendance/Take'

const TABS = [['take', 'Take attendance'], ['records', 'Records'], ['reports', 'Reports']]

export default function Attendance({ cls }) {
  const [tab, setTab] = useState('take')
  return (
    <div className="space-y-3">
      <Tabs label="Attendance" value={tab} onChange={setTab} options={TABS} />
      {tab === 'take' ? <Take cls={cls} /> : tab === 'records' ? <Records classes={[cls]} /> : <Reports classes={[cls]} />}
    </div>
  )
}
