/* Put resources into a class's course materials, as drafts. */
import { useState } from 'react'
import { Button, Drawer } from '../../../../components/portal/ui'
import { fits, itemType } from '../../../../contentbank/model'
import { classTitle } from '../../lib/classes'
import { addToCourse } from '../../services/contentBank'
import { field, link, note } from '../kit'

export default function UseInCourse({ resources, title, classes, onClose }) {
  const [classId, setClassId] = useState(classes[0]?.id ?? '')
  const cls = classes.find((c) => c.id === classId)
  const [moduleId, setModuleId] = useState('')
  const [name, setName] = useState(title ?? '')
  const [linked, setLinked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const module = moduleId === 'new' ? null : cls?.modules.find((m) => m.id === moduleId) ?? (title ? null : cls?.modules[0])
  const isNew = !module
  const tooBig = resources.filter((r) => cls && r.size > cls.maxFileMB * 1048576)
  const ok = resources.filter((r) => fits(r, itemType(r)) && !tooBig.includes(r))
  const add = async () => {
    setBusy(true)
    await addToCourse(ok, classId, module?.id, name.trim(), linked)
    setBusy(false)
    setDone(true)
  }
  return (
    <Drawer title="Add to a course" onClose={onClose}>
      {!cls ? <p className={note}>Create a class first.</p> : done ? (
        <div className="space-y-4">
          <p className="text-sm">Added as drafts to {classTitle(cls)}. Students see them only after you publish them there.</p>
          <a className={link} href={`/teacher/materials?class=${classId}`}>Open its course materials</a>
        </div>
      ) : (
        <div className="space-y-4">
          <p className={note}>{ok.length === 1 ? `“${ok[0].title}”` : `${ok.length} resources`} will be added as drafts. Nothing is published.</p>
          <label className="block text-sm font-medium">Class<select value={classId} onChange={(e) => { setClassId(e.target.value); setModuleId('') }} className={field}>{classes.map((c) => <option key={c.id} value={c.id}>{classTitle(c)}</option>)}</select></label>
          <label className="block text-sm font-medium">Module<select value={module?.id ?? 'new'} onChange={(e) => setModuleId(e.target.value)} className={field}>{cls.modules.map((m) => <option key={m.id} value={m.id}>{m.week}: {m.title}</option>)}<option value="new">+ New module</option></select></label>
          {isNew && <label className="block text-sm font-medium">New module name<input value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>}
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">How to add</legend>
            {[[false, 'Independent copy', 'Edit it in the course without changing the library.'], [true, 'Linked', 'Saving a new version in the Content Bank updates the course item too.']].map(([v, t, hint]) => (
              <label key={t} className="flex cursor-pointer gap-3 rounded-2xl border border-night/12 p-3 text-sm has-checked:border-night"><input type="radio" name="how" className="mt-1 accent-night" checked={linked === v} onChange={() => setLinked(v)} /><span><span className="block font-semibold">{t}</span><span className={note}>{hint}</span></span></label>
            ))}
          </fieldset>
          {tooBig.length > 0 && <p role="alert" className="text-sm font-medium text-[#a4452b]">{tooBig.length} left out: larger than this class's {cls.maxFileMB} MB file limit.</p>}
          <Button className="w-full" disabled={busy || !ok.length || (isNew && !name.trim())} onClick={add}>{busy ? 'Adding…' : 'Add as draft'}</Button>
        </div>
      )}
    </Drawer>
  )
}
