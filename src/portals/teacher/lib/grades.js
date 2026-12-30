import { autoMarked, autoOf, maxOf, paperOf, tried } from '../../../assessments/model'
import { closedFor, penaltyMarks } from '../../../assignments/model'

/* All marks, attendance and risk figures are worked out here, so every screen agrees. */
export const today = () => new Date().toLocaleDateString('en-CA') // yyyy-mm-dd, local
export const nowLocal = () => `${today()}T${new Date().toTimeString().slice(0, 5)}`
export const niceDate = (d) => (d ? new Date(d.length === 10 ? `${d}T00:00` : d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
export const niceWhen = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '')

export const active = (cls) => cls.students.filter((s) => s.status === 'active')
export const presentMarks = ['P', 'L', 'OD']
export const heldSessions = (cls) => cls.sessions.filter((s) => s.status !== 'cancelled' && Object.keys(s.marks).length)

export function attendance(cls, sid) {
  const mine = heldSessions(cls).filter((s) => s.marks[sid])
  const attended = mine.filter((s) => presentMarks.includes(s.marks[sid])).length
  return { attended, held: mine.length, percent: mine.length ? Math.round((attended / mine.length) * 100) : null }
}

export const examMax = maxOf
export const autoScore = autoOf

/* {score, pending}: score is null until there is something to count */
export function examResult(exam, sid) {
  const w = exam.work[sid]
  if (!w) return { score: null, pending: false }
  if (w.marks != null) return { score: w.marks, pending: false }
  if (!w.answers) return { score: null, pending: false }
  const written = paperOf(exam, w).filter((q) => !autoMarked(q))
  const unmarked = written.some((q) => w.manual?.[q.id] == null)
  const score = autoScore(exam.questions, w.answers) + written.reduce((n, q) => n + (w.manual?.[q.id] ?? 0), 0)
  return { score, pending: unmarked }
}

/* every graded thing in a class, in one shape. `released` says whether the student may see that mark. */
export const gradeItems = (cls) => [
  ...cls.assignments.filter((a) => a.published && !(a.publishAt > nowLocal())).map((a) => ({
    id: a.id, kind: 'assignment', title: a.title, max: a.max, closed: (sid) => closedFor(a, sid),
    raw: (sid) => a.work[sid]?.marks ?? null, penalty: (sid) => (a.work[sid]?.marks != null ? penaltyMarks(a, a.work[sid], sid) : 0),
    released: (sid) => Boolean(a.work[sid]?.released), submitted: (sid) => Boolean(a.work[sid]),
  })),
  ...cls.exams.filter((e) => e.published).map((e) => ({
    id: e.id, kind: 'exam', type: e.kind, title: e.title, max: examMax(e), closed: () => (e.end || e.start) < nowLocal(),
    raw: (sid) => { const r = examResult(e, sid); return r.pending ? null : r.score }, penalty: () => 0,
    released: (sid) => Boolean(e.results || (e.instant && tried(e.work[sid]) && !examResult(e, sid).pending)), submitted: (sid) => tried(e.work[sid]),
  })),
]

/* what moderation adds for one student: the change for everyone plus any change for them alone */
export const moderationFor = (cls, id, sid) => (cls.moderation[id]?.add ?? 0) + (cls.adjust?.[id]?.[sid]?.add ?? 0)
const within = (v, max) => Math.round(Math.min(max, Math.max(0, v)) * 100) / 100

/* the mark that counts: awarded, less any late penalty, plus moderation */
export function finalMark(cls, item, sid) {
  const raw = item.raw(sid)
  return raw == null ? null : within(raw - item.penalty(sid) + moderationFor(cls, item.id, sid), item.max)
}

export const BANDS = [['O', 91], ['A+', 81], ['A', 71], ['B+', 61], ['B', 56], ['C', 50]]
export const bandsOf = (cls) => cls?.rules?.bands ?? BANDS
export const gradeLetter = (p, cls) => (p == null ? '-' : bandsOf(cls).find(([, min]) => p >= min)?.[0] ?? 'F')

export const PARTS = [['assignment', 'Assignments'], ['exam', 'Quizzes and exams'], ['attendance', 'Attendance']]
/* weighted total out of 100 and its parts. A part with nothing to count yet is left out and the rest are scaled up.
   Work that is past its date and was never handed in counts as zero.
   With `publishedOnly`, only marks released to the student count: this is what the student sees. */
export function breakdown(cls, sid, publishedOnly = false) {
  const items = gradeItems(cls)
  const part = (kind) => {
    let got = 0
    let out = 0
    for (const i of items.filter((x) => x.kind === kind)) {
      const shown = !publishedOnly || i.released(sid)
      const m = (shown ? finalMark(cls, i, sid) : null) ?? (i.closed(sid) && !i.submitted(sid) ? 0 : null)
      if (m == null) continue
      got += m
      out += i.max
    }
    return out ? (got / out) * 100 : null
  }
  const values = { assignment: part('assignment'), exam: part('exam'), attendance: attendance(cls, sid).percent }
  const parts = PARTS.map(([key, name]) => ({ key, name, percent: values[key] == null ? null : Math.round(values[key]), weight: cls.rules.weights[key], exact: values[key] }))
  const counted = parts.filter((p) => p.exact != null && p.weight > 0)
  const weight = counted.reduce((n, p) => n + p.weight, 0)
  return { parts, total: weight ? Math.round(counted.reduce((n, p) => n + p.exact * p.weight, 0) / weight) : null }
}
export const total = (cls, sid, publishedOnly) => breakdown(cls, sid, publishedOnly).total

export const missing = (cls, sid) => gradeItems(cls).filter((i) => i.closed(sid) && !i.submitted(sid)).length

export function riskReasons(cls, sid) {
  const a = attendance(cls, sid).percent
  const t = total(cls, sid)
  const m = missing(cls, sid)
  return [
    a != null && a < cls.rules.shortage && `Attendance ${a}%`,
    t != null && t < cls.rules.pass && `Average ${t}%`,
    m >= 2 && `${m} items not handed in`,
  ].filter(Boolean)
}

/* share of assessments handed in */
export function progress(cls, sid) {
  const items = gradeItems(cls)
  return items.length ? Math.round((items.filter((i) => i.submitted(sid)).length / items.length) * 100) : 0
}

export function toMark(cls) {
  const ids = new Set(active(cls).map((s) => s.id))
  const rows = []
  for (const a of cls.assignments) {
    const n = Object.entries(a.work).filter(([sid, w]) => ids.has(sid) && w.marks == null && !w.returned).length
    if (n) rows.push({ id: a.id, title: a.title, count: n, tab: 'assignments' })
  }
  for (const e of cls.exams) {
    const n = Object.keys(e.work).filter((sid) => ids.has(sid) && examResult(e, sid).pending).length
    if (n) rows.push({ id: e.id, title: e.title, count: n, tab: 'assessments' })
  }
  return rows
}

export const assignmentStatus = (cls, a) => {
  if (!a.published) return 'Draft'
  if (a.publishAt > nowLocal()) return 'Upcoming'
  if (a.due >= nowLocal()) return 'Active'
  const works = active(cls).map((s) => a.work[s.id]).filter(Boolean)
  return works.length && works.every((w) => w.marks != null) ? 'Completed' : 'Overdue'
}
export const examStatus = (e) => {
  if (!e.published) return 'Draft'
  if (e.publishAt > nowLocal() || e.start > nowLocal()) return 'Scheduled'
  if ((e.end || e.start) > nowLocal()) return 'Ongoing'
  return e.results ? 'Closed' : 'Completed'
}
export const postStatus = (p) => (p.publishAt > nowLocal() ? 'Scheduled' : 'Published')
export const average = (list) => { const v = list.filter((x) => x != null); return v.length ? Math.round(v.reduce((n, x) => n + x, 0) / v.length) : null }

const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const overlap = (a, b) => minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end)
/* ids of dated sessions that clash with another of the same teacher */
export function conflicts(classes) {
  const out = new Set()
  const sessions = classes.flatMap((c) => c.sessions.filter((s) => s.status !== 'cancelled' && !s.substitute))
  for (const x of sessions) for (const y of sessions) if (x !== y && x.date === y.date && overlap(x, y)) out.add(x.id)
  return out
}
