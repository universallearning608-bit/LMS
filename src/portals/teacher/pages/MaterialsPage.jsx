/* Course materials starts from a class: choose it, then build its content. */
import { ArrowRight, ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Card, ring, tones } from '../../../components/portal/ui'
import { isLive } from '../../../content/model'
import { Empty, link, note } from '../components/kit'
import { classTitle } from '../lib/classes'
import { active } from '../lib/grades'
import { useData } from '../services/teacherApi'
import Content from './class/Content'

export default function MaterialsPage() {
  const { classes } = useData()
  const open = classes.filter((c) => c.status !== 'archived')
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const cls = open.find((c) => c.id === id)
  const choose = (next) => {
    setId(next)
    window.history.replaceState(null, '', next ? `?class=${next}` : window.location.pathname)
    window.scrollTo(0, 0)
  }

  if (cls) return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => choose('')} className={`inline-flex items-center gap-1 ${link}`}><ChevronLeft size={15} aria-hidden /> All classes</button>
        <h2 className="min-w-0 font-display text-lg font-semibold tracking-tight">{classTitle(cls)}</h2>
        <a className={`ml-auto ${link}`} href={`/teacher/class?id=${cls.id}&tab=materials`}>Open class space</a>
      </div>
      <Content key={cls.id} cls={cls} />
    </>
  )
  if (!open.length) return <Empty>Create a class first. <a className={link} href="/teacher/classes?new=1">Create a class</a></Empty>
  return (
    <>
      <p className={`mb-4 ${note}`}>Choose a class to create and organise its learning content.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {open.map((c) => {
          const items = c.modules.flatMap((m) => m.items)
          const live = items.filter(isLive).length
          return (
            <button key={c.id} type="button" onClick={() => choose(c.id)} className={`rounded-3xl text-left ${ring}`}>
              <Card className="h-full transition-colors hover:border-night/30">
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${tones[c.tone]}`}>{c.code}</span>
                <p className="mt-3 font-display text-lg font-semibold tracking-tight">{c.subject}</p>
                <p className={note}>{c.name}</p>
                <p className="mt-4 flex items-center justify-between gap-2 text-sm">
                  <span>{c.modules.length} modules, {live} published{items.length > live && `, ${items.length - live} unpublished`}</span>
                  <ArrowRight size={16} aria-hidden />
                </p>
                <p className={note}>{active(c).length} students</p>
              </Card>
            </button>
          )
        })}
      </div>
    </>
  )
}
