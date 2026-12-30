/* Modules and lessons. Drag to reorder, or use the arrows. A lesson opens in place of the list. */
import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, ring } from '../../../../components/portal/ui'
import { LESSON_TYPES, blankLesson, lessonProblem, uid } from '../../../../courses/model'
import { confirm } from '../../services/notify'
import { Chip, Empty, field } from '../kit'
import { Remove } from '../content/parts'
import LessonEditor from './LessonEditor'

const move = (list, from, to) => { const [x] = list.splice(from, 1); list.splice(to, 0, x) }
const icon = `grid size-8 shrink-0 place-items-center rounded-full text-night/55 hover:bg-night/6 disabled:opacity-25 ${ring}`

export default function CurriculumStep({ content, set }) {
  const [editing, setEditing] = useState(null) // { m: moduleId, l: lessonId }
  const [adding, setAdding] = useState('')
  const [drag, setDrag] = useState(null) // { m, l }  indexes; l is null for a module
  const module = content.modules.find((m) => m.id === editing?.m)
  const lesson = module?.items.find((l) => l.id === editing?.l)

  if (lesson) return (
    <LessonEditor key={lesson.id} content={content} lesson={lesson} module={module}
      change={(patch) => set((c) => { const m = c.modules.find((x) => x.id === module.id); m.items = m.items.map((l) => (l.id === lesson.id ? { ...l, ...patch } : l)) })}
      close={() => setEditing(null)} />
  )

  const addLesson = (moduleId, type) => {
    const fresh = blankLesson(type)
    set((c) => { c.modules.find((m) => m.id === moduleId).items.push(fresh) })
    setAdding('')
    setEditing({ m: moduleId, l: fresh.id })
  }
  const drop = (m, l) => {
    if (!drag) return
    set((c) => {
      if (drag.l == null) { move(c.modules, drag.m, m) } else {
        const [x] = c.modules[drag.m].items.splice(drag.l, 1)
        c.modules[m].items.splice(l ?? c.modules[m].items.length, 0, x)
      }
    })
    setDrag(null)
  }
  const start = (e, value) => { e.stopPropagation(); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); setDrag(value) }
  const over = (e) => { if (drag) e.preventDefault() }

  return (
    <div className="space-y-3">
      {!content.modules.length && <Empty>Start with a module, then add lessons inside it.</Empty>}
      {content.modules.map((m, i) => (
        <div key={m.id} onDragOver={over} onDrop={(e) => { e.preventDefault(); drop(i) }}>
          <Card className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span draggable onDragStart={(e) => start(e, { m: i, l: null })} onDragEnd={() => setDrag(null)} title="Drag to reorder module" className="cursor-grab p-1 text-night/35"><GripVertical size={17} aria-hidden /></span>
              <span className="shrink-0 text-sm font-semibold">Module {i + 1}</span>
              <input aria-label={`Module ${i + 1} title`} value={m.title} placeholder="Module title" onChange={(e) => set((c) => { c.modules[i].title = e.target.value })} className={`${field} !mt-0 !h-9 min-w-0 flex-1 basis-40`} />
              <span className="ml-auto flex items-center">
              <button type="button" aria-label="Move module up" disabled={i === 0} onClick={() => set((c) => move(c.modules, i, i - 1))} className={icon}><ArrowUp size={14} /></button>
              <button type="button" aria-label="Move module down" disabled={i === content.modules.length - 1} onClick={() => set((c) => move(c.modules, i, i + 1))} className={icon}><ArrowDown size={14} /></button>
              <Remove label="Delete module" onClick={async () => { if (await confirm('Delete this module?', 'Its lessons are deleted too. Its assessments move to the end of the course.', 'Delete')) set((c) => { c.modules.splice(i, 1); c.assessments.forEach((a) => { if (a.moduleId === m.id) a.moduleId = '' }) }) }} />
              </span>
            </div>
            <input aria-label={`Module ${i + 1} summary`} value={m.summary} placeholder="One-line summary (optional)" onChange={(e) => set((c) => { c.modules[i].summary = e.target.value })} className={`${field} !mt-0 !h-9`} />
            <ul className="space-y-1.5">
              {m.items.map((l, k) => (
                <li key={l.id} draggable onDragStart={(e) => start(e, { m: i, l: k })} onDragEnd={() => setDrag(null)} onDragOver={over} onDrop={(e) => { if (drag?.l == null) return; e.preventDefault(); e.stopPropagation(); drop(i, k) }} className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-night/10 bg-white px-2 py-1.5">
                  <GripVertical size={15} aria-hidden className="shrink-0 cursor-grab text-night/30" />
                  <button type="button" onClick={() => setEditing({ m: m.id, l: l.id })} className={`min-w-0 flex-1 basis-40 text-left ${ring}`}>
                    <span className="block truncate text-sm font-medium">{l.title || 'Untitled lesson'}</span>
                    <span className="block text-xs text-night/50">{LESSON_TYPES[l.type]}, {l.duration} min{l.preview ? ', free preview' : ''}</span>
                  </button>
                  {lessonProblem(l) && <Chip tone="warn">Incomplete</Chip>}
                  <span className="ml-auto flex items-center">
                  <button type="button" aria-label={`Edit ${l.title || 'lesson'}`} onClick={() => setEditing({ m: m.id, l: l.id })} className={icon}><Pencil size={14} /></button>
                  <button type="button" aria-label="Move lesson up" disabled={k === 0} onClick={() => set((c) => move(c.modules[i].items, k, k - 1))} className={icon}><ArrowUp size={14} /></button>
                  <button type="button" aria-label="Move lesson down" disabled={k === m.items.length - 1} onClick={() => set((c) => move(c.modules[i].items, k, k + 1))} className={icon}><ArrowDown size={14} /></button>
                  <Remove label="Delete lesson" onClick={async () => { if (await confirm('Delete this lesson?', l.title, 'Delete')) set((c) => { c.modules[i].items.splice(k, 1) }) }} />
                  </span>
                </li>
              ))}
            </ul>
            {adding === m.id ? (
              <div className="rounded-2xl bg-night/4 p-3">
                <p className="mb-2 text-sm font-medium">What kind of lesson?</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(LESSON_TYPES).map(([type, label]) => <Button key={type} variant="light" onClick={() => addLesson(m.id, type)}>{label}</Button>)}
                  <button type="button" className="px-3 text-sm underline" onClick={() => setAdding('')}>Cancel</button>
                </div>
              </div>
            ) : <Button variant="light" onClick={() => setAdding(m.id)}><Plus size={14} aria-hidden /> Add lesson</Button>}
          </Card>
        </div>
      ))}
      <Button onClick={() => set((c) => { c.modules.push({ id: uid(), title: '', summary: '', items: [] }) })}><Plus size={15} aria-hidden /> Add module</Button>
    </div>
  )
}
