/* One class: take or correct attendance, or see each student's percentage. */
import { useState } from 'react'
import { Tabs } from '../../../../components/portal/ui'
import Percentages from '../../components/attendance/Percentages'
import Take from '../../components/attendance/Take'

export default function Attendance({ cls }) {
  const [tab, setTab] = useState('take')
  return (
    <div className="space-y-3">
      <Tabs label="Attendance" value={tab} onChange={setTab} options={[['take', 'Take attendance'], ['percentage', 'Student percentage']]} />
      {/* kept mounted so unsubmitted marks survive a look at the other tab */}
      <div hidden={tab !== 'take'}><Take cls={cls} /></div>
      {tab === 'percentage' && <Percentages cls={cls} />}
    </div>
  )
}
