/* The admin portal's data. No server: saved in this browser. Classes made in the educator portal are
   read from its store, so both portals show the same records. Invitations, emails and payments are
   never sent; the screens say so. */
import { useMemo, useSyncExternalStore } from 'react'
import { directory, accountKey } from '../../teacher/services/directory'
import { active, attendance, average, conflicts, examResult, gradeItems, heldSessions, nowLocal, presentMarks, today, total } from '../../teacher/lib/grades'
import { toast } from '../../teacher/services/notify'
import { uid, update as updateFaculty, useAllData } from '../../teacher/services/teacherApi'
import { tenant } from '../../teacher/services/tenant'
import { seedAdmin } from './sample'

const KEY = 'learnivora-admin-v1'
let state = null
const listeners = new Set()
const load = () => {
  try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved?.version === 1) return { ...saved, viewAs: 'admin' } } catch { /* start from the sample */ }
  return seedAdmin()
}
const get = () => (state ??= load())
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); listeners.forEach((l) => l()) } })

export function update(change) {
  const next = structuredClone(get())
  change(next)
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { toast('This browser could not save the change.', 'bad') }
  listeners.forEach((l) => l())
}
export const useAdmin = () => useSyncExternalStore(subscribe, get)

/* every admin action goes through here, so it always lands in the activity log */
export function act(action, entity, type, change, message) {
  update((s) => {
    change?.(s)
    s.log.unshift({ id: uid(), at: new Date().toISOString(), user: s.me.name, action, entity, type })
    s.log = s.log.slice(0, 500)
  })
  if (message !== null) toast(message ?? `${action}: ${entity}`)
}

export const ROLES = {
  admin: ['Institution administrator', 'Full control of the institution, its people, settings and billing.'],
  coordinator: ['Academic coordinator', 'Runs day-to-day academic administration.'],
  head: ['Department head', 'Monitors educators, classes and results.'],
  educator: ['Educator', 'Uses the educator portal only: own classes, teaching, attendance and marks.'],
  student: ['Student', 'Uses the student portal only: own classes, work and results.'],
}
export const MODULES = [
  ['institution', 'Institution management'], ['educators', 'Educators'], ['students', 'Student directory'], ['staff', 'Staff, roles and permissions'],
  ['classes', 'Class oversight'], ['operations', 'Attendance, assessments, grades and curriculum'], ['announcements', 'Communication'],
  ['reports', 'Reports and analytics'], ['logs', 'Import, export and audit logs'], ['billing', 'Subscription and billing'], ['settings', 'Institution settings'],
]
/* educator and student accounts can never be given administrative access */
export const levelOf = (s, role, module) => (role === 'admin' ? 'manage' : s.permissions[role]?.[module] ?? 'none')
export function useCan(module) {
  const s = useAdmin()
  return levelOf(s, s.viewAs, module) === 'manage'
}

/* ---------- classes, students and the figures made from them ---------- */
export function useInstitution() {
  const s = useAdmin()
  const faculty = useAllData()
  return useMemo(() => build(s, faculty), [s, faculty])
}

function build(s, faculty) {
  const threshold = s.settings.attendanceThreshold
  const live = faculty.classes.filter((c) => c.institutionId === tenant.id)
  const classes = [...live.map((c) => ({ ...c, source: 'educator', createdAt: c.createdAt ?? '2026-07-06' })), ...s.classes.map((c) => ({ ...c, source: 'sample' }))]
  const educatorById = Object.fromEntries(s.educators.map((e) => [e.id, e]))
  const rows = classes.map((c) => {
    const students = active(c)
    const versions = c.curriculum?.versions ?? []
    const doc = versions.at(-1) ?? c.curriculum?.draft ?? null
    const passed = c.modules.filter((m) => m.taught).length
    return {
      ...c,
      title: `${c.subject} – ${c.name}`,
      educator: educatorById[c.facultyId] ?? null,
      enrolled: students.length,
      attendancePct: average(students.map((x) => attendance(c, x.id).percent)),
      performance: average(students.map((x) => total(c, x.id))),
      curriculumStatus: versions.length ? 'Published' : c.curriculum?.draft ? 'Draft' : 'Missing',
      doc,
      covered: c.modules.length ? Math.round((passed / c.modules.length) * 100) : 0,
      missingAttendance: c.status === 'published' && students.length ? c.sessions.filter((x) => x.status !== 'cancelled' && x.date < today() && !Object.keys(x.marks).length) : [],
    }
  })

  const facultyAccounts = { ...(faculty.accounts ?? {}) }
  const accounts = directory(rows)
  const students = [...accounts.values()].map((a) => {
    const current = a.classes.filter((x) => x.cls.status !== 'archived' && x.record.status === 'active')
    const attend = average(current.map((x) => attendance(x.cls, x.record.id).percent))
    const score = average(current.map((x) => total(x.cls, x.record.id)))
    return {
      ...a,
      key: accountKey(a),
      department: a.department || a.classes[0].cls.department,
      programme: a.programme || a.classes[0].cls.programme,
      academicYear: (current[0] ?? a.classes[0]).cls.academicYear,
      current,
      educators: [...new Set(current.map((x) => x.cls.educator?.name).filter(Boolean))],
      attendancePct: attend,
      performance: score,
      status: facultyAccounts[accountKey(a)]?.status ?? 'active',
      atRisk: (attend != null && attend < threshold) || (score != null && score < s.settings.passMark),
    }
  })
  /* the same name in the same department under two IDs is worth a look */
  const names = Map.groupBy(students, (x) => `${x.name.trim().toLowerCase()}|${x.department}`)
  const duplicates = [...names.values()].filter((g) => g.length > 1)

  const exams = rows.flatMap((c) => c.exams.filter((e) => e.published).map((e) => {
    const ids = active(c).map((x) => x.id)
    const sat = ids.filter((id) => e.work[id]).length
    const pending = ids.filter((id) => e.work[id] && examResult(e, id).pending).length
    const now = nowLocal()
    const status = e.start > now ? 'Upcoming' : (e.end || e.start) > now ? 'Ongoing' : 'Completed'
    const max = e.questions.reduce((n, q) => n + (q.marks ?? 0), 0)
    const scores = ids.map((id) => examResult(e, id).score).filter((v) => v != null)
    return { id: `${c.id}-${e.id}`, title: e.title, cls: c, start: e.start, status, sat, of: ids.length, pending, results: Boolean(e.results), average: max && scores.length ? Math.round((average(scores) / max) * 100) : null }
  }))
  const toEvaluate = rows.map((c) => {
    const ids = new Set(active(c).map((x) => x.id))
    const assignments = c.assignments.reduce((n, a) => n + Object.entries(a.work).filter(([id, w]) => ids.has(id) && w.marks == null && !w.returned).length, 0)
    return { cls: c, count: assignments + exams.filter((e) => e.cls.id === c.id).reduce((n, e) => n + e.pending, 0) }
  }).filter((x) => x.count)

  return { classes: rows, students, duplicates, exams, toEvaluate, educators: s.educators, live: rows.filter((c) => c.status === 'published') }
}

export const sessionsOf = (classes) => classes.flatMap((c) => c.sessions.filter((x) => x.status !== 'cancelled').map((x) => ({ ...x, cls: c })))
export const clashIds = (classes) => conflicts(classes.filter((c) => c.status === 'published'))
export const presentShare = (session) => { const v = Object.values(session.marks); return v.length ? Math.round((v.filter((m) => presentMarks.includes(m)).length / v.length) * 100) : null }

/* attendance week by week, oldest first */
export function attendanceTrend(classes, weeks = 6) {
  const all = classes.flatMap((c) => heldSessions(c))
  return Array.from({ length: weeks }, (_, i) => {
    const end = new Date(); end.setDate(end.getDate() - 7 * (weeks - 1 - i))
    const from = new Date(end); from.setDate(from.getDate() - 7)
    const inWeek = all.filter((x) => x.date > from.toLocaleDateString('en-CA') && x.date <= end.toLocaleDateString('en-CA'))
    return { name: end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), value: average(inWeek.map(presentShare)) }
  }).filter((x) => x.value != null)
}

export const groupAverage = (rows, key, value) => [...Map.groupBy(rows.filter((r) => r[key]), (r) => r[key])].map(([name, list]) => ({ name, value: average(list.map((x) => x[value])), count: list.length })).filter((x) => x.value != null)
export const groupCount = (rows, key) => [...Map.groupBy(rows.filter((r) => r[key]), (r) => r[key])].map(([name, list]) => ({ name, value: list.length }))
export const completion = (c) => {
  const items = gradeItems(c).filter((i) => i.closed(''))
  const ids = active(c).map((x) => x.id)
  return items.length && ids.length ? Math.round((items.reduce((n, i) => n + ids.filter((id) => i.submitted(id)).length, 0) / (items.length * ids.length)) * 100) : null
}

/* ---------- changes to class records, whichever store holds them ---------- */
export function changeClass(cls, change) {
  if (cls.source === 'educator') updateFaculty((d) => change(d.classes.find((c) => c.id === cls.id)))
  else update((s) => change(s.classes.find((c) => c.id === cls.id)))
}
export function setStudentStatus(student, status) {
  updateFaculty((d) => {
    d.accounts ??= {}
    const entry = { ...d.accounts[student.key] }
    if (status === 'active') delete entry.status
    else entry.status = status
    d.accounts[student.key] = entry
  })
  for (const { cls } of student.classes.filter((x) => x.cls.status !== 'archived')) {
    changeClass(cls, (c) => {
      for (const x of c.students) {
        if (accountKey(x) !== student.key) continue
        if (status !== 'active' && x.status === 'active') Object.assign(x, { status: 'inactive', held: true })
        else if (status === 'active' && x.held) { x.status = 'active'; delete x.held }
      }
    })
  }
  act(status === 'active' ? 'Activated student account' : 'Deactivated student account', student.name, 'Student')
}
/* moves one enrolment; marks already given stay with the class they were given in */
export function transfer(student, from, to) {
  const record = from.students.find((x) => accountKey(x) === student.key)
  changeClass(from, (c) => { c.students.find((x) => x.id === record.id).status = 'withdrawn' })
  changeClass(to, (c) => {
    const old = c.students.find((x) => accountKey(x) === student.key)
    if (old) old.status = 'active'
    else c.students.push({ ...record, status: 'active' })
  })
  act('Transferred student', `${student.name}: ${from.subject} to ${to.subject}`, 'Student')
}
/* gives every record of `drop` the identity of `keep` */
export function mergeStudents(keep, drop) {
  for (const { cls } of drop.classes) {
    changeClass(cls, (c) => {
      const has = c.students.some((x) => accountKey(x) === keep.key)
      for (const x of c.students) {
        if (!has && accountKey(x) === drop.key) Object.assign(x, { register: keep.register, email: keep.email, name: keep.name })
      }
      if (has) c.students = c.students.filter((x) => accountKey(x) !== drop.key) // already enrolled under the kept ID
    })
  }
  act('Merged duplicate student records', `${drop.register} into ${keep.register}`, 'Student')
}

/* the educator portal notes its own actions on each class; show them beside the admin's */
export function useActivity() {
  const s = useAdmin()
  const faculty = useAllData()
  return useMemo(() => [
    ...s.log,
    ...faculty.classes.flatMap((c) => (c.log ?? []).map((x, i) => ({ id: `${c.id}-${i}`, at: x.at, user: s.educators.find((e) => e.id === c.facultyId)?.name ?? 'Educator', action: x.text, entity: c.subject, type: 'Class' }))),
  ].sort((a, b) => new Date(b.at) - new Date(a.at)), [s, faculty])
}
