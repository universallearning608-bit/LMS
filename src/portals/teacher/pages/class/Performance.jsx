import { useState } from 'react'
import { Tabs } from '../../../../components/portal/ui'
import Gradebook from './Gradebook'
import Reports from './Reports'

export default function Performance({ cls }) {
  const [tab, setTab] = useState('grades')
  return (
    <>
      <div className="mb-4"><Tabs label="View" value={tab} onChange={setTab} options={[['grades', 'Gradebook'], ['progress', 'Progress and reports']]} /></div>
      {tab === 'grades' ? <Gradebook cls={cls} /> : <Reports cls={cls} />}
    </>
  )
}
