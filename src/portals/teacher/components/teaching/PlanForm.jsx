/* The plan for one timetable session: what will be taught and how. */
import { useState } from 'react'
import { Button, Drawer } from '../../../../components/portal/ui'
import { latest } from '../../../../curriculum/model'
import { TEACHING_METHODS, byTime, curriculumTopics, diary, entryFor, lessonFor, lessons, sessionOf, timed, topicStatus, unitsOf } from '../../../../teaching/model'
import { classTitle } from '../../lib/classes'
import { niceDate, today } from '../../lib/grades'
import { confirm, toast } from '../../services/notify'
import { uid, updateClass, useData } from '../../services/teacherApi'
import { field, link } from '../kit'
import { weekday } from '../sessionForm'
import { Box, TopicPicker, footer, sheet } from './parts'

export const when = (s) => `${weekday(s.date)} ${niceDate(s.date)}, ${s.start}`

export default function PlanForm({ cls: opened, classes, session: fixed, date: startDate, onClose, onSaved }) {
  const data = useData()
  const [classId, setClassId] = useState(opened.id)
  const cls = classes.find((c) => c.id === classId) ?? opened
  const [date, setDate] = useState(fixed?.date ?? startDate ?? today())
  const [slot, setSlot] = useState('')
  const [time, setTime] = useState({ start: '09:00', end: '10:00' })
  /* the timetabled classes of that day still waiting for a plan */
  const open = cls.sessions.filter((s) => s.date === date && s.status !== 'cancelled' && !lessonFor(cls, s.id)).sort(byTime)
  const session = fixed ?? open.find((s) => s.id === slot) ?? (slot === 'new' ? null : open[0]) ?? null
  const plan = fixed ? lessonFor(cls, fixed.id) : undefined
  const known = curriculumTopics(cls)
  const ownOf = (topics) => topics.filter((t) => !known.some((k) => k.id === t.id))
  const [v, setV] = useState(() => ({ topics: (plan?.topics ?? []).filter((t) => known.some((k) => k.id === t.id)), own: ownOf(plan?.topics ?? []).map((t) => t.title).join('\n'), objectives: plan?.objectives ?? '', methods: plan?.methods ?? [], outcomes: plan?.outcomes ?? '', references: plan?.references ?? '', shared: plan?.shared ?? true }))
  const [left, setLeft] = useState({})
  const pickClass = (id) => { setClassId(id); setSlot(''); setV((x) => ({ ...x, topics: [] })) }
  const set = (name) => (value) => setV((x) => ({ ...x, [name]: value }))
  const leave = (name) => () => setLeft((l) => ({ ...l, [name]: true }))

  /* earlier plans of this class, and of other classes taking the same subject */
  const earlier = classes.filter((c) => c.subject === cls.subject).flatMap((c) => lessons(c).filter((l) => !(c.id === cls.id && l.sessionId === session?.id)).map((l) => ({ c, l: timed(c, l) }))).sort((a, b) => byTime(b.l, a.l))
  const reuse = (key) => {
    const found = earlier.find((x) => x.l.id === key)
    if (!found) return
    const { l } = found
    /* another class has its own topic ids, so fall back to the title */
    const topics = l.topics.map((t) => known.find((k) => k.id === t.id) ?? known.find((k) => k.title === t.title)).filter(Boolean).map(({ id, unitId, title }) => ({ id, unitId, title }))
    setV({ topics, own: l.topics.filter((t) => !known.some((k) => k.title === t.title)).map((t) => t.title).join('\n'), objectives: l.objectives, methods: l.methods, outcomes: l.outcomes, references: l.references, shared: l.shared })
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
  const own = [...new Set(v.own.split('\n').map((x) => x.trim()).filter(Boolean))]
  const timeOk = Boolean(session) || (time.start && time.end > time.start)
  const valid = Boolean(date) && timeOk && v.topics.length + own.length > 0

  const save = (e) => {
    e.preventDefault()
    if (!valid) return
    /* no timetabled class then: the plan brings its own extra session */
    const target = session ?? { id: uid(), seriesId: '', date, ...time, type: 'Lecture', delivery: 'In-person', room: cls.classroom ?? '', link: '', title: '', notes: '', recording: '', substitute: '', status: 'scheduled', marks: {} }
    updateClass(cls.id, (c) => {
      if (!session) c.sessions.push({ ...target })
      c.lessons ??= []
      const { own: _, ...rest } = v
      const topics = [...v.topics, ...own.map((title) => plan?.topics.find((t) => t.title === title) ?? { id: `own-${uid()}`, unitId: '', title })]
      const next = { ...rest, topics, objectives: v.objectives.trim(), outcomes: v.outcomes.trim(), references: v.references.trim(), id: plan?.id ?? uid(), sessionId: target.id, date: target.date, start: target.start, end: target.end, type: target.type, movedFrom: plan?.movedFrom, updatedAt: new Date().toISOString() }
      c.lessons = [...c.lessons.filter((l) => l.id !== next.id), next]
    }, `Saved the lesson plan for ${niceDate(target.date)}`)
    onSaved?.(cls.id, target.date)
    onClose()
  }

  /* sessions this plan could move to */
  const free = plan ? cls.sessions.filter((s) => s.id !== session.id && s.status !== 'cancelled' && !lessonFor(cls, s.id) && !entryFor(cls, s.id) && s.date >= session.date).sort(byTime).slice(0, 20) : []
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

  const holiday = data.holidays.find((h) => h.date === date)
  return (
    <Drawer title={plan ? 'Edit lesson plan' : 'Add lesson plan'} onClose={onClose}>
      {fixed ? (
        <div className="rounded-xl bg-night px-4 py-3 text-ink">
          <p className="text-sm font-semibold">{classTitle(cls)}</p>
          <p className="mt-0.5 text-xs text-ink/65">{when(fixed)} to {fixed.end} · {fixed.type}</p>
        </div>
      ) : null}
      <form noValidate onSubmit={save} className={`mt-5 space-y-5 ${sheet}`}>
        {!fixed && (
          <div className="space-y-4 rounded-xl border border-night/10 bg-night/[0.025] p-4">
            <label className="block text-sm font-medium">Class
              <select value={cls.id} onChange={(e) => pickClass(e.target.value)} className={`${field} bg-white font-normal`}>{classes.map((c) => <option key={c.id} value={c.id}>{classTitle(c)}</option>)}</select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Date
                <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setSlot('') }} className={`${field} bg-white font-normal`} />
              </label>
              <label className="block text-sm font-medium">Period
                <select value={session?.id ?? 'new'} onChange={(e) => setSlot(e.target.value)} className={`${field} bg-white font-normal`}>
                  {open.map((s) => <option key={s.id} value={s.id}>{s.start} to {s.end}, {s.type}</option>)}
                  <option value="new">Another time</option>
                </select>
              </label>
            </div>
            {!session && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[['start', 'Starts'], ['end', 'Ends']].map(([k, label]) => <label key={k} className="block text-sm font-medium">{label}<input type="time" value={time[k]} onChange={(e) => setTime({ ...time, [k]: e.target.value })} className={`${field} bg-white font-normal`} /></label>)}
                </div>
                <p className="text-xs text-night/55">This adds an extra session to your timetable at this time.{!timeOk && ' The end must be after the start.'}</p>
              </>
            )}
            {holiday && <p className="text-xs font-semibold">That day is a holiday: {holiday.title}.</p>}
          </div>
        )}
        {earlier.length > 0 && (
          <label className="block text-sm font-medium">Reuse a previous plan
            <select value="" onChange={(e) => reuse(e.target.value)} className={`${field} font-normal`}>
              <option value="">Start fresh, or choose one</option>
              {earlier.slice(0, 30).map(({ c, l }) => <option key={l.id} value={l.id}>{niceDate(l.date)}: {l.topics.map((t) => t.title).join(', ')}{c.id === cls.id ? '' : ` (${c.section})`}</option>)}
            </select>
          </label>
        )}
        {known.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Topics from the curriculum</legend>
            <TopicPicker key={cls.id} units={unitsOf(cls)} picked={v.topics} status={topicStatus(diary(cls))} onChange={set('topics')} />
          </fieldset>
        )}
        <div>
          <Box label={known.length ? 'Other topics' : 'What will you teach?'} value={v.own} onChange={set('own')} onBlur={leave('own')} hint="One topic per line." rows={known.length ? 2 : 3} problem={left.own && !(v.topics.length + own.length) && 'Add at least one topic.'} />
        </div>
        <details open={Boolean(plan?.objectives || plan?.methods?.length || plan?.outcomes || plan?.references)} className="rounded-xl border border-night/12 px-3">
          <summary className="cursor-pointer py-3 text-sm font-semibold">More details <span className="font-normal text-night/50">(optional)</span></summary>
          <div className="space-y-5 pb-4">
            <Box label="Lesson objectives" value={v.objectives} onChange={set('objectives')} />
            <fieldset>
              <legend className="text-sm font-medium">Teaching methods</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {TEACHING_METHODS.map((m) => (
                  <label key={m} className="flex cursor-pointer items-center gap-2 rounded-lg border border-night/12 px-3 py-2 text-sm font-medium hover:border-night/35 has-checked:border-night has-checked:bg-night has-checked:text-ink">
                    <input type="checkbox" className="size-3.5 accent-mint" checked={v.methods.includes(m)} onChange={(e) => set('methods')(e.target.checked ? [...v.methods, m] : v.methods.filter((x) => x !== m))} />{m}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <Box label="Expected outcomes" value={v.outcomes} onChange={set('outcomes')} />
              {suggest('outcomes', 'Add a course outcome', outcomes)}
            </div>
            <div>
              <Box label="Reference materials" value={v.references} onChange={set('references')} hint="Books, chapters or links." />
              {suggest('references', 'Add from class content', materials)}
            </div>
          </div>
        </details>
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
