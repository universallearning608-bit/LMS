/* Where this student stands in each academic class, worked out from what educators have published and
   what the student has actually opened. Reads the same saved data the
   educator screens write; replace with API calls when there is a server. */
import { announcements, isLive as liveNotice, order } from '../../../announcements/model'
import { completion, liveItems, lockedBy, record } from '../../../content/model'
import { latest } from '../../../curriculum/model'
import { attendance, nowLocal } from '../../teacher/lib/grades'
import { updateClass, useData } from '../../teacher/services/teacherApi'
import { educators, faculty, tenant } from '../../teacher/services/tenant'
import { standing } from '../components/Assessments'
import { student } from '../data'

const me = student.register.trim().toLowerCase()
const byStart = (a, b) => (a.date + a.start).localeCompare(b.date + b.start)
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

export const classLink = (cls, tab, item) => `/student/courses?class=${cls.id}${tab ? `&tab=${tab}` : ''}${item ? `&item=${item}` : ''}`
export const educatorOf = (cls) => [faculty, ...educators].find((e) => e.id === (cls.educatorId || cls.facultyId)) ?? faculty

/* every published learning item of a class, in teaching order, with why it may still be locked */
export function itemsOf(cls, sid) {
  return cls.modules.flatMap((m) => liveItems(m).map((item) => ({ m, item, lock: lockedBy(cls, m, item, sid), r: record(cls, sid, item.id) })))
}

/* Class -> unit -> topic -> material, with units in the order of the published curriculum */
export function unitTree(cls, sid) {
  const units = (latest(cls)?.units ?? []).map((u) => ({ title: u.title, topics: [] }))
  const find = (list, title) => list.find((x) => same(x.title, title)) ?? list[list.push({ title, topics: [], rows: [] }) - 1]
  for (const row of itemsOf(cls, sid)) {
    const unit = find(units, row.m.unit?.trim() || row.m.title)
    const topic = row.m.topics?.find((t) => t.id === row.item.topic)?.title || (row.m.unit ? row.m.title : 'General')
    find(unit.topics, topic).rows.push(row)
  }
  return units
}

/* the last thing opened if it is unfinished, otherwise the next one that is open to the student */
export function resumeIn(items) {
  const open = items.filter((x) => !x.lock)
  const last = open.filter((x) => x.r?.at).sort((a, b) => b.r.at.localeCompare(a.r.at))[0]
  if (last && !last.r.done) return { ...last, last }
  const next = open.slice(last ? open.indexOf(last) + 1 : 0).find((x) => !x.r?.done) ?? open.find((x) => !x.r?.done)
  return next ? { ...next, last } : { last }
}

export const nextSession = (cls) => cls.sessions.filter((s) => s.status !== 'cancelled' && `${s.date}T${s.end || s.start}` >= nowLocal()).sort(byStart)[0]
export const noticesOf = (cls) => announcements(cls).filter(liveNotice).sort(order)

/* What the educator has put up in a class that this student has not looked at yet: materials not opened,
   quizzes not started, and a new version of the curriculum. Assignments have their own page. */
function freshIn(cls, sid, items, doc) {
  if (cls.status === 'archived') return { materials: [], work: [], curriculum: [] }
  const seen = new Set(cls.seen?.[sid])
  const out = (x) => x.published && !(x.publishAt > nowLocal()) && !x.work?.[sid] && !seen.has(x.id)
  return {
    materials: items.filter((x) => !x.r?.opened && !seen.has(x.item.id)).map((x) => x.item.id),
    work: cls.exams.filter((e) => out(e) && standing(e, e.work[sid], sid).group < 2).map((e) => e.id),
    curriculum: doc && !seen.has(`curriculum-${doc.version}`) ? [`curriculum-${doc.version}`] : [],
  }
}

export const markSeen = (cls, sid, ids) => updateClass(cls.id, (c) => {
  c.seen ??= {}
  c.seen[sid] = [...new Set([...(c.seen[sid] ?? []), ...ids])]
})

function summary(cls, sid) {
  const items = itemsOf(cls, sid)
  const progress = completion(cls, sid)
  /* finishing every lesson published so far is not the end of a class: its term being over is */
  const over = cls.academicYear < tenant.academicYear
  const doc = latest(cls)
  return {
    cls, sid, items, progress, doc,
    fresh: freshIn(cls, sid, items, doc),
    phase: cls.status === 'archived' ? 'archived' : over ? 'completed' : 'active',
    attendance: attendance(cls, sid).percent,
    next: cls.status === 'archived' ? null : nextSession(cls),
    resume: resumeIn(items),
  }
}

/* only classes this student is on the roll of and that have been opened to students */
export function useMyClasses() {
  return useData().classes.flatMap((cls) => {
    const opened = cls.status === 'published' || (cls.status === 'archived' && cls.statusBefore !== 'draft')
    const mine = opened && cls.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === me)
    return mine ? [summary(cls, mine.id)] : []
  })
}
