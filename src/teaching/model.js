/* Lesson plans and the teaching diary, shared by both portals. They sit on the class and point at what
   already exists: a timetable session (when) and curriculum topics (what). Neither is copied here.
   cls.lessons   = [{ id, sessionId, date, start, end, type, topics, objectives, methods, outcomes, references, shared, movedFrom }]
   cls.diary     = [{ id, sessionId, date, start, end, type, topics: [{ id, unitId, title, status, planned }], reason, extra,
                      homework, activities, summary, next, observations, engagement, remarks, published, savedAt }]
   cls.weekGoals = { [monday]: text }
   Topic titles are kept beside their ids so history stays readable after the curriculum changes. */
import { latest, METHODS } from '../curriculum/model'
import { shift } from '../portals/teacher/components/sessionForm'
import { today } from '../portals/teacher/lib/grades'

export const TEACHING_METHODS = [...METHODS, 'Demonstration', 'Problem solving', 'Group activity', 'Flipped class']
export const ENGAGEMENT = ['Very engaged', 'Engaged', 'Mixed', 'Low']
export const STATUS = { done: 'Covered', partial: 'Partly covered', missed: 'Missed' }

export const mondayOf = (date) => shift(date, -((new Date(`${date}T12:00`).getDay() + 6) % 7))
export const byTime = (a, b) => (a.date + a.start).localeCompare(b.date + b.start)
export const lessons = (cls) => cls.lessons ?? []
export const diary = (cls) => cls.diary ?? []
export const sessionOf = (cls, record) => cls.sessions.find((s) => s.id === record.sessionId)
/* a plan or diary entry takes its date and time from the timetable; the stored copy is used only if the session is gone */
export const timed = (cls, record) => {
  const s = sessionOf(cls, record)
  return s ? { ...record, date: s.date, start: s.start, end: s.end, type: s.type, room: s.room, cancelled: s.status === 'cancelled' } : { ...record, gone: true }
}
export const lessonFor = (cls, sessionId) => lessons(cls).find((l) => l.sessionId === sessionId)
export const entryFor = (cls, sessionId) => diary(cls).find((e) => e.sessionId === sessionId)

export const unitsOf = (cls) => latest(cls)?.units ?? []
export const curriculumTopics = (cls) => unitsOf(cls).flatMap((u) => u.topics.map((t) => ({ id: t.id, unitId: u.id, title: t.title, unit: u.title })))

/* where each topic stands after all the entries given: covered once stays covered */
export function topicStatus(entries) {
  const rank = { missed: 1, partial: 2, done: 3 }
  const out = new Map()
  for (const e of entries) for (const t of e.topics) if (rank[t.status] > (rank[out.get(t.id)] ?? 0)) out.set(t.id, t.status)
  return out
}

export function progress(cls, day = today()) {
  const entries = diary(cls).map((e) => timed(cls, e)).sort(byTime)
  const plans = lessons(cls).map((l) => timed(cls, l)).filter((l) => !l.cancelled).sort(byTime)
  const status = topicStatus(entries)
  const rows = curriculumTopics(cls).map((t) => {
    const planned = plans.find((l) => l.topics.some((x) => x.id === t.id))
    const has = (e) => e.topics.find((x) => x.id === t.id)
    const taught = entries.find((e) => has(e)?.status === 'done')
    const last = entries.filter(has).at(-1)
    const state = status.get(t.id) === 'done' ? 'done' : status.get(t.id) === 'partial' ? 'partial' : 'pending'
    const late = state !== 'done' && planned && planned.date < day
    const why = !late ? '' : !last ? 'Diary not recorded' : has(last).status === 'missed' ? 'Missed' : 'Partly covered'
    return { ...t, state, plannedOn: planned?.date ?? '', doneOn: taught?.date ?? '', behind: Boolean(late), why }
  })
  const count = (state) => rows.filter((r) => r.state === state).length
  const extra = [...new Set(entries.flatMap((e) => e.extra))]
  return { rows, total: rows.length, done: count('done'), partial: count('partial'), pending: count('pending'), extra, behind: rows.filter((r) => r.behind), percent: rows.length ? Math.round((count('done') / rows.length) * 100) : 0 }
}

/* cumulative topics planned and completed by the end of each week */
export function weeklySeries(cls, day = today()) {
  const { rows } = progress(cls, day)
  const dates = rows.flatMap((r) => [r.plannedOn, r.doneOn]).filter(Boolean).sort()
  if (!dates.length) return []
  const out = []
  for (let week = mondayOf(dates[0]); week <= mondayOf(dates.at(-1) > day ? dates.at(-1) : day); week = shift(week, 7)) {
    const end = shift(week, 6)
    out.push({
      week,
      planned: rows.filter((r) => r.plannedOn && r.plannedOn <= end).length,
      actual: week > day ? null : rows.filter((r) => r.doneOn && r.doneOn <= end).length,
    })
  }
  return out
}

/* What a student may see. Fields are picked one by one, so a private remark added later stays private. */
export const studentEntry = (cls, e) => {
  const t = timed(cls, e)
  return {
    id: e.id, date: t.date, start: t.start, type: t.type,
    covered: e.topics.filter((x) => x.status === 'done').map((x) => x.title),
    partial: e.topics.filter((x) => x.status === 'partial').map((x) => x.title),
    missed: e.topics.filter((x) => x.status === 'missed').map((x) => x.title),
    extra: [...e.extra], summary: e.summary, homework: e.homework, activities: e.activities,
  }
}

export const emptyText = (s) => !String(s ?? '').trim()
