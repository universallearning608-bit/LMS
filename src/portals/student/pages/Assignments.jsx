import { Upload } from 'lucide-react'
import { useState } from 'react'
import CourseArt from '../components/CourseArt'
import { Button, Drawer, Tabs, ring, tones } from '../components/ui'
import { assignments, courses } from '../data'

const course = (id) => courses.find((c) => c.id === id)

export default function Assignments() {
  const [list, setList] = useState(assignments)
  const [tab, setTab] = useState('due')
  const [open, setOpen] = useState(null)
  const shown = list.filter((a) => a.status === tab)
  const count = (s) => list.filter((a) => a.status === s).length

  return (
    <div className="mx-auto max-w-3xl">
      <Tabs label="Status" value={tab} onChange={setTab} options={[['due', `To do (${count('due')})`], ['submitted', `Submitted (${count('submitted')})`], ['marked', `Marked (${count('marked')})`]]} />
      <ul className="mt-4 space-y-3">
        {shown.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => setOpen(a)} className={`flex w-full items-center gap-4 rounded-3xl border border-night/6 bg-white p-4 text-left hover:border-night/25 ${ring}`}>
              <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${tones[course(a.course).tone]}`}><CourseArt name={course(a.course).art} className="size-11" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{a.title}</span>
                <span className="block text-sm text-night/55">{course(a.course).name}. {a.due}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{a.score != null ? `${a.score}/${a.marks}` : `${a.marks} marks`}</span>
            </button>
          </li>
        ))}
        {!shown.length && <li className="py-10 text-center text-night/55">Nothing here yet.</li>}
      </ul>
      {open && <Detail item={open} onClose={() => setOpen(null)} onSubmit={() => { setList((l) => l.map((a) => (a.id === open.id ? { ...a, status: 'submitted', due: 'Submitted just now' } : a))); setOpen(null) }} />}
    </div>
  )
}

function Detail({ item, onClose, onSubmit }) {
  const [file, setFile] = useState(null)
  return (
    <Drawer title={item.title} onClose={onClose}>
      <p className="text-sm text-night/55">{course(item.course).name}, {item.marks} marks. {item.due}</p>
      <h3 className="mt-5 text-sm font-semibold">{item.status === 'marked' ? `Feedback, ${item.score} out of ${item.marks}` : 'Instructions'}</h3>
      <p className="mt-1 text-sm leading-relaxed text-night/70">{item.brief}</p>
      {item.status === 'due' && (
        <>
          <label className="mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-night/15 p-6 text-center text-sm focus-within:border-night hover:border-night/40">
            <Upload size={20} aria-hidden />
            <span className="break-all">{file?.name ?? 'Choose a file to upload'}</span>
            <input type="file" className="sr-only" onChange={(e) => setFile(e.target.files[0] ?? null)} />
          </label>
          <Button className="mt-4 w-full" disabled={!file} onClick={onSubmit}>Submit assignment</Button>
          <p className="mt-2 text-center text-xs text-night/45">Demo only: the file stays on your device.</p>
        </>
      )}
    </Drawer>
  )
}
