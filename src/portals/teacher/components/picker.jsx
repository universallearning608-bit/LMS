import { classOption } from '../lib/classes'
/* Runs a class tab from a portal-wide page: choose the class, get the same tool. */
import { useState } from 'react'
import { useData } from '../services/teacherApi'
import { Empty, Pick, link } from './kit'

export default function ClassPicker({ tab, children }) {
  const { classes } = useData()
  const open = classes.filter((c) => c.status !== 'archived')
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const cls = open.find((c) => c.id === id) ?? open[0]
  if (!cls) return <Empty>Create a class first. <a className={link} href="/teacher/classes?new=1">Create a class</a></Empty>
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <Pick label="Class" value={cls.id} onChange={setId} options={open.map(classOption)} />
        <a className={link} href={`/teacher/class?id=${cls.id}&tab=${tab}`}>Open class space</a>
      </div>
      <div key={cls.id}>{children(cls, (next) => { window.location.href = `/teacher/class?id=${cls.id}&tab=${next}` })}</div>
    </>
  )
}
