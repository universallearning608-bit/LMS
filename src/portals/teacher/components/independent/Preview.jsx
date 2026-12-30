/* The course exactly as a student meets it. Nothing done here is saved. */
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button, Tabs } from '../../../../components/portal/ui'
import Detail from '../../../../courses/Detail'
import Player from '../../../../courses/Player'

export default function Preview({ content, back, embedded = false }) {
  const [view, setView] = useState('page')
  const [record, setRecord] = useState({ name: 'Sample Student', progress: {}, attempts: {}, bookmarks: [], last: '' })
  const change = (fn) => setRecord((r) => { const next = structuredClone(r); fn(next); return next })
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!embedded ? <Button variant="light" onClick={back}><ArrowLeft size={15} aria-hidden /> Courses</Button> : <p className="text-sm text-night/55">Preview. Nothing is saved.</p>}
        <Tabs label="Preview" value={view} onChange={setView} options={[['page', 'Course page'], ['learn', 'Learning screen']]} />
      </div>
      {view === 'page'
        ? <Detail content={content} action={<Button className="w-full" onClick={() => setView('learn')}>Try the learning screen</Button>} />
        : <Player content={content} record={record} change={change} onAsk={() => {}} back={() => setView('page')} />}
    </div>
  )
}
