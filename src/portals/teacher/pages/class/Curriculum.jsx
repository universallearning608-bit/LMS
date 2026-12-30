/* One class's curriculum: published versions, the draft, and how class work maps to units. */
import { useState } from 'react'
import { Button, Card, Heading } from '../../../../components/portal/ui'
import Summary from '../../../../curriculum/Summary'
import CurriculumView from '../../../../curriculum/View'
import { announce, copyDoc, draftOf, latest, publishDoc, publishProblems, reusable, saveDraft, startDraft, syncModules, versions } from '../../../../curriculum/model'
import CurriculumEditor from '../../components/curriculum/Editor'
import { Chip, Empty, field, link, note } from '../../components/kit'
import { sessionName } from '../../components/sessionForm'
import { classTitle } from '../../lib/classes'
import { niceDate } from '../../lib/grades'
import { confirm, toast } from '../../services/notify'
import { updateClass, useData } from '../../services/teacherApi'
import { faculty } from '../../services/tenant'

export default function Curriculum({ cls, open }) {
  const { classes } = useData()
  const draft = draftOf(cls)
  const current = latest(cls)
  const history = versions(cls)
  const [viewing, setViewing] = useState(0) // version number; 0 is the newest
  const [mode, setMode] = useState(draft && !current ? 'edit' : 'view')
  const [tell, setTell] = useState(true)
  const [change, setChange] = useState('')
  const archived = cls.status === 'archived'
  const editing = mode === 'edit' && draft && !archived
  const shown = history.find((v) => v.version === viewing) ?? current
  const problems = draft ? publishProblems(draft, cls.programme) : []
  /* which documents students can open today: only those in the latest published version of an open class */
  const fileStatus = (f) => {
    if (!current?.files?.some((x) => x.fileId === f.fileId && x.name === f.name && x.category === f.category)) return ['warn', 'Draft, not visible']
    return cls.status === 'published' ? ['good', 'Visible to students'] : ['warn', 'Hidden until the class is open']
  }
  const sources = classes.filter((c) => c.id !== cls.id && reusable(c))

  const edit = () => { updateClass(cls.id, startDraft); setMode('edit') }
  const set = (fn) => updateClass(cls.id, (c) => { const next = structuredClone(c.curriculum.draft); fn(next); saveDraft(c, next) })
  const publish = () => {
    updateClass(cls.id, (c) => { publishDoc(c, c.curriculum.draft, change); if (tell && c.status === 'published') announce(c, faculty.name) }, `Published curriculum version ${history.length + 1}`)
    setMode('view'); setViewing(0); setChange('')
  }
  const reuse = async (id) => {
    const source = classes.find((c) => c.id === id)
    if (!source) return
    if (draft && !(await confirm('Replace the draft?', 'The draft you have now is overwritten. Published versions are kept.', 'Replace'))) return
    updateClass(cls.id, (c) => saveDraft(c, copyDoc(reusable(source), `${classTitle(source)}, ${source.academicYear}`)), 'Curriculum copied into a draft')
    setMode('edit')
  }
  const discard = async () => await confirm('Discard the draft?', current ? 'Students keep seeing the published version.' : 'Everything in the draft is lost.', 'Discard') && (updateClass(cls.id, (c) => { c.curriculum.draft = null }, 'Draft discarded'), setMode('view'))
  const materials = () => {
    let added = 0
    updateClass(cls.id, (c) => { added = syncModules(c, shown) })
    toast(added ? `Added ${added} hidden module${added > 1 ? 's' : ''} to Course materials` : 'Every unit already has a module')
  }

  return (
    <div className="space-y-3">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex flex-wrap gap-2">
              {current ? <Chip tone="good">Version {current.version} published</Chip> : <Chip tone="warn">Not published</Chip>}
              {draft && <Chip tone="warn">Draft in progress</Chip>}
            </p>
            <p className={`mt-1 ${note}`}>{cls.academicYear}, semester {cls.semester}{current && `. Last published ${niceDate(current.publishedAt.slice(0, 10))}`}{cls.status === 'draft' && '. Students see it after you publish the class'}</p>
          </div>
          {!archived && (
            <div className="flex flex-wrap gap-2">
              {sources.length > 0 && <select aria-label="Reuse a curriculum from another class" value="" onChange={(e) => reuse(e.target.value)} className={`${field} !mt-0 !h-10 !w-auto max-w-56`}><option value="">Reuse from…</option>{sources.map((c) => <option key={c.id} value={c.id}>{classTitle(c)}, {c.academicYear}</option>)}</select>}
              {editing ? <Button variant="light" onClick={() => setMode('view')}>{current ? 'View published' : 'Preview'}</Button> : <Button variant={draft || !current ? 'dark' : 'light'} onClick={edit}>{draft ? 'Continue draft' : current ? 'Edit as new version' : 'Create curriculum'}</Button>}
              {draft && <button type="button" className={link} onClick={discard}>Discard draft</button>}
            </div>
          )}
        </div>
      </Card>

      {editing ? (
        <>
          {draft.reusedFrom && <p className={note}>Copied from {draft.reusedFrom}.</p>}
          <CurriculumEditor doc={draft} set={set} cls={cls} fileStatus={fileStatus} />
          <Card className="space-y-3">
            {problems.length > 0 && <ul role="status" className="list-disc pl-5 text-sm text-[#a4452b]">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
            {current && <label className="block text-sm font-medium">What changed? (optional)<input value={change} onChange={(e) => setChange(e.target.value)} className={field} /></label>}
            {cls.status === 'published' && <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={tell} onChange={(e) => setTell(e.target.checked)} />Announce it to students</label>}
            <div className="flex flex-wrap items-center gap-3">
              <Button disabled={problems.length > 0} onClick={publish}>Publish version {history.length + 1}</Button>
              <span className={note}>The draft saves as you type.</span>
            </div>
          </Card>
        </>
      ) : shown ? (
        <>
          {shown.version !== current.version && <p role="status" className="text-sm font-medium">You are viewing version {shown.version}, an earlier record. <button type="button" className={link} onClick={() => setViewing(0)}>Back to the latest</button></p>}
          <CurriculumView cls={cls} doc={shown} fileStatus={shown.version === current.version ? fileStatus : () => ['warn', 'Earlier version']} />
          <Card>
            <Heading>OBE summary and report</Heading>
            <Summary key={shown.version} cls={cls} doc={shown} state={`Published version ${shown.version}`} />
          </Card>
          <ClassWork cls={cls} doc={current} open={open} readOnly={archived} />
          <Card>
            <Heading>Version history</Heading>
            <ul className="divide-y divide-night/8 text-sm">
              {[...history].reverse().map((v) => (
                <li key={v.version} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><strong>Version {v.version}</strong>, {niceDate(v.publishedAt.slice(0, 10))}, {v.academicYear}<span className="block text-night/55">{v.note || (v.reusedFrom ? `Reused from ${v.reusedFrom}` : 'No note')}</span></span>
                  <button type="button" className={link} onClick={() => { setViewing(v.version); window.scrollTo(0, 0) }}>View</button>
                </li>
              ))}
            </ul>
          </Card>
          {!archived && <Button variant="light" onClick={materials}>Create course material modules from units</Button>}
        </>
      ) : draft ? <CurriculumView cls={cls} doc={draft} fileStatus={fileStatus} /> : <Empty>No curriculum yet.</Empty>}
    </div>
  )
}

/* tie assignments, quizzes and timetable sessions to units; students then see them under each unit */
function ClassWork({ cls, doc, open, readOnly }) {
  if (!doc.units.length) return null
  const rows = [
    ...cls.assignments.map((a) => [a.id, 'Assignment', a.title, 'assignments']),
    ...cls.exams.map((e) => [e.id, 'Quiz or exam', e.title, 'assessments']),
    ...[...cls.sessions].filter((s) => s.status !== 'cancelled').sort((a, b) => a.date.localeCompare(b.date)).map((s) => [s.id, 'Attendance session', `${niceDate(s.date)}: ${sessionName(s)}`, 'attendance']),
  ]
  const tag = (id, unitId) => updateClass(cls.id, (c) => { c.unitLinks ??= {}; if (unitId) c.unitLinks[id] = unitId; else delete c.unitLinks[id] })
  return (
    <Card>
      <Heading>Class work by unit</Heading>
      <p className={`mb-2 ${note}`}>Students see linked work under its unit. Course material modules are matched to units by name.</p>
      {rows.length ? (
        <ul className="max-h-96 divide-y divide-night/8 overflow-y-auto text-sm">
          {rows.map(([id, kind, title, tab]) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <button type="button" className="min-w-0 text-left" onClick={() => open(tab)}><span className="block font-medium">{title}</span><span className="text-night/55">{kind}</span></button>
              <select aria-label={`Unit for ${title}`} disabled={readOnly} value={doc.units.some((u) => u.id === cls.unitLinks?.[id]) ? cls.unitLinks[id] : ''} onChange={(e) => tag(id, e.target.value)} className={`${field} !mt-0 !h-9 !w-56 max-w-full`}>
                <option value="">Not linked</option>{doc.units.map((u) => <option key={u.id} value={u.id}>{u.title}</option>)}
              </select>
            </li>
          ))}
        </ul>
      ) : <p className={note}>No assignments, quizzes or sessions yet.</p>}
    </Card>
  )
}
