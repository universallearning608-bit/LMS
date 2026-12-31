/* The plan for one timetable session: what will be taught and how. */
import { useState } from 'react'
import { Button, Drawer } from '../../../../components/portal/ui'
import { latest } from '../../../../curriculum/model'
import { TEACHING_METHODS, byTime, curriculumTopics, diary, emptyText, entryFor, lessonFor, lessons, sessionOf, timed, topicStatus, unitsOf } from '../../../../teaching/model'
import { classTitle } from '../../lib/classes'
import { niceDate } from '../../lib/grades'
import { confirm, toast } from '../../services/notify'
import { uid, updateClass } from '../../services/teacherApi'
import { field, link } from '../kit'
import { weekday } from '../sessionForm'
import { Box, TopicPicker, error, footer, sheet } from './parts'

export const when = (s) => `${weekday(s.date)} ${niceDate(s.date)}, ${s.start}`

export default function PlanForm({ cls, classes, session, onClose }) {
  const plan = lessonFor(cls, session.id)
  const known = curriculumTopics(cls)
  const [v, setV] = useState(() => ({ topics: plan?.topics ?? [], objectives: plan?.objectives ?? '', methods: plan?.methods ?? [], outcomes: plan?.outcomes ?? '', references: plan?.references ?? '', shared: plan?.shared ?? true }))
  const [left, setLeft] = useState({})
  const set = (name) => (value) => setV((x) => ({ ...x, [name]: value }))
  const leave = (name) => () => setLeft((l) => ({ ...l, [name]: true }))

  /* earlier plans of this class, and of other classes taking the same subject */
  const earlier = classes.filter((c) => c.subject === cls.subject).flatMap((c) => lessons(c).filter((l) => !(c.id === cls.id && l.sessionId === session.id)).map((l) => ({ c, l: timed(c, l) }))).sort((a, b) => byTime(b.l, a.l))
  const reuse = (key) => {
    const found = earlier.find((x) => x.l.id === key)
    if (!found) return
    const { l } = found
    /* another class has its own topic ids, so fall back to the title */
    const topics = l.topics.map((t) => known.find((k) => k.id === t.id) ?? known.find((k) => k.title === t.title)).filter(Boolean).map(({ id, unitId, title }) => ({ id, unitId, title }))
    setV({ topics, objectives: l.objectives, methods: l.methods, outcomes: l.outcomes, references: l.references, shared: l.shared })
    toast('Plan copied. Check it, then save.')
  }
  const materials = [...new Set(cls.modules.flatMap((m) => m.items.map((i) => i.title)))]
  const outcomes = (latest(cls)?.clos ?? []).map((c) => c.text).filter(Boolean)
  const add = (name, line) => line && !v[name].includes(line) && set(name)(v[name].trim() ? `${v[name].trim()}\n${line}` : line)
  const suggest = (name, label, items) => items.length > 0 && (
    <select aria-label={label} value="" onChange={(e) => add(name, e.target.value)} className={`${field} !mt-1.5 !h-9`}>
      <option value="">{label}</option>{items.map((x) => <option key={x}>{x}</option>)}
    </select>
  )
  const valid = v.topics.length > 0 && !emptyText(v.objectives) && v.methods.length > 0

  const save = (e) => {
    e.preventDefault()
    if (!valid) return
    updateClass(cls.id, (c) => {
      c.lessons ??= []
      const next = { ...v, objectives: v.objectives.trim(), outcomes: v.outcomes.trim(), references: v.references.trim(), id: plan?.id ?? uid(), sessionId: session.id, date: session.date, start: session.start, end: session.end, type: session.type, movedFrom: plan?.movedFrom, updatedAt: new Date().toISOString() }
      c.lessons = [...c.lessons.filter((l) => l.id !== next.id), next]
    }, `Saved the lesson plan for ${niceDate(session.date)}`)
    onClose()
  }

  /* sessions this plan could move to */
  const free = cls.sessions.filter((s) => s.id !== session.id && s.status !== 'cancelled' && !lessonFor(cls, s.id) && !entryFor(cls, s.id) && s.date >= session.date).sort(byTime).slice(0, 20)
  const move = (to) => {
    const target = cls.sessions.find((s) => s.id === to)
    if (!target) return
    updateClass(cls.id, (c) => {
      const l = c.lessons.find((x) => x.id === plan.id)
      const from = sessionOf(c, l) ?? l
      Object.assign(l, { movedFrom: l.movedFrom ?? { date: from.date, start: from.start }, sessionId: target.id, date: target.date, start: target.start, end: target.end, type: target.type })
    }, `Moved the lesson plan to ${niceDate(target.date)}`)
    onClose()
  }
  const remove = async () => {
    onClose()
    if (await confirm('Delete this lesson plan?', `The session on ${niceDate(session.date)} stays on the timetable.`, 'Delete plan')) updateClass(cls.id, (c) => { c.lessons = c.lessons.filter((l) => l.id !== plan.id) }, 'Lesson plan deleted')
  }

  return (
    <Drawer title={plan ? 'Edit lesson plan' : 'Plan this lesson'} onClose={onClose}>
      <div className="rounded-xl bg-night px-4 py-3 text-ink">
        <p className="text-sm font-semibold">{classTitle(cls)}</p>
        <p className="mt-0.5 text-xs text-ink/65">{when(session)} to {session.end} · {session.type}</p>
      </div>
      <form noValidate onSubmit={save} className={`mt-5 space-y-5 ${sheet}`}>
        {earlier.length > 0 && (
          <label className="block text-sm font-medium">Reuse a previous plan
            <select value="" onChange={(e) => reuse(e.target.value)} className={`${field} font-normal`}>
              <option value="">Start fresh, or choose one</option>
              {earlier.slice(0, 30).map(({ c, l }) => <option key={l.id} value={l.id}>{niceDate(l.date)}: {l.topics.map((t) => t.title).join(', ')}{c.id === cls.id ? '' : ` (${c.section})`}</option>)}
            </select>
          </label>
        )}
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Units and topics</legend>
          <TopicPicker units={unitsOf(cls)} picked={v.topics} status={topicStatus(diary(cls))} onChange={(t) => { set('topics')(t); leave('topics')() }} />
          {left.topics && !v.topics.length && <p className={error}>Choose at least one topic.</p>}
        </fieldset>
        <Box label="Lesson objectives" value={v.objectives} onChange={set('objectives')} onBlur={leave('objectives')} problem={left.objectives && emptyText(v.objectives) && 'This is needed.'} />
        <fieldset>
          <legend className="text-sm font-medium">Teaching methods</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {TEACHING_METHODS.map((m) => (
              <label key={m} className="flex cursor-pointer items-center gap-2 rounded-lg border border-night/12 px-3 py-2 text-sm font-medium hover:border-night/35 has-checked:border-night has-checked:bg-night has-checked:text-ink">
                <input type="checkbox" className="size-3.5 accent-mint" checked={v.methods.includes(m)} onChange={(e) => { set('methods')(e.target.checked ? [...v.methods, m] : v.methods.filter((x) => x !== m)); leave('methods')() }} />{m}
              </label>
            ))}
          </div>
          {left.methods && !v.methods.length && <p className={error}>Choose at least one method.</p>}
        </fieldset>
        <div>
          <Box label="Expected outcomes" value={v.outcomes} onChange={set('outcomes')} />
          {suggest('outcomes', 'Add a course outcome', outcomes)}
        </div>
        <div>
          <Box label="Reference materials" value={v.references} onChange={set('references')} hint="Books, chapters or links." />
          {suggest('references', 'Add from course materials', materials)}
        </div>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={v.shared} onChange={(e) => set('shared')(e.target.checked)} />Show these topics to students as upcoming</label>
        <div className={footer}><Button type="submit" className="w-full !rounded-lg" disabled={!valid}>Save lesson plan</Button></div>
      </form>
      {plan && (
        <div className={`mt-10 space-y-3 border-t border-night/10 pt-4 ${sheet}`}>
          <label className="block text-sm font-medium">Move this plan to another session
            <select value="" onChange={(e) => move(e.target.value)} disabled={!free.length} className={`${field} font-normal`}>
              <option value="">{free.length ? 'Choose a session' : 'No free session after this one'}</option>
              {free.map((s) => <option key={s.id} value={s.id}>{when(s)}, {s.type}</option>)}
            </select>
          </label>
          <button type="button" className={link} onClick={remove}>Delete plan</button>
        </div>
      )}
    </Drawer>
  )
}
