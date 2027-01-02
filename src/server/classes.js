/* Keeps the portals' class data and the server in step.
   Saved on the server so far: a class's details, curriculum, code and joining rules, requests to join, who is on
   the roll, the weekly periods and dated sessions, holidays, the class content with its files, and what each
   student has opened, finished or answered in it. Everything else in a class (attendance, assignments, exams,
   posts) is still kept in this browser. */
import { toast } from '../portals/teacher/services/notify'
import { account, call, server } from './client'

const DETAILS = ['id', 'subject', 'code', 'name', 'campus', 'department', 'programme', 'academicYear', 'year', 'semester', 'section', 'description', 'classroom',
  'capacity', 'expected', 'tone', 'status', 'statusBefore', 'selfEnrol', 'approval', 'prerequisites', 'weekly', 'rules', 'curriculum']
const details = (c) => Object.fromEntries(DETAILS.map((k) => [k, c[k] ?? null]))
const onServer = (id) => /^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(id) // the server's student ids; ids made in the browser are short

let take = () => {} // set by teacherApi: puts the server's classes and their teaching into the portal's data
let waiting = 0 // changes not saved yet
let turn = Promise.resolve()

export const online = () => Boolean(server && account.id)

export async function refreshClasses() {
  if (!online() || account.role === 'admin' || waiting) return
  const [list, teaching] = await Promise.all([call('lms_my_classes'), call('lms_my_teaching')])
  if (!waiting) take(list, teaching) // a change made meanwhile is newer than this answer
}

/* first load, and again whenever the person comes back to the tab, so new requests and classes show up */
export async function startClasses(receive) {
  take = receive
  if (!online()) return
  await refreshClasses()
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshClasses().catch(() => {}) })
  window.addEventListener('beforeunload', (e) => { if (waiting) e.preventDefault() })
}

const text = JSON.stringify
const changed = (rows, old) => { const was = new Map(old.map((x) => [x.id, text(x)])); return rows.filter((x) => was.get(x.id) !== text(x)) }
const dropped = (rows, old) => { const now = new Set(rows.map((x) => x.id)); return old.filter((x) => !now.has(x.id)).map((x) => x.id) }

/* a class's schedule and content as flat rows, in the order they are shown */
const sessionRows = (c) => (c?.sessions ?? []).map(({ marks, ...s }) => s) // marks are attendance, kept apart
const moduleRows = (c) => (c?.modules ?? []).map(({ items, ...m }, position) => ({ ...m, position }))
const itemRows = (c) => (c?.modules ?? []).flatMap((m) => m.items.map((i, position) => ({ ...i, moduleId: m.id, position })))

/* what changed in the schedule and content of one class, or null */
function teachingChange(old, c) {
  const p = {
    sessions: changed(sessionRows(c), sessionRows(old)), dropSessions: dropped(sessionRows(c), sessionRows(old)),
    modules: changed(moduleRows(c), moduleRows(old)), dropModules: dropped(moduleRows(c), moduleRows(old)),
    items: changed(itemRows(c), itemRows(old)), dropItems: dropped(itemRows(c), itemRows(old)),
  }
  if (text(old?.noClass ?? []) !== text(c.noClass ?? [])) p.noClass = c.noClass ?? []
  for (const k of Object.keys(p)) if (k !== 'noClass' && !p[k].length) delete p[k]
  return Object.keys(p).length ? p : null
}

/* the student's own progress, the only thing a student changes here */
function studentChanges(before, after) {
  const jobs = []
  for (const c of after) {
    const old = before.find((x) => x.id === c.id)
    const was = old?.progress?.[account.id] ?? {}
    for (const [item, value] of Object.entries(c.progress?.[account.id] ?? {})) {
      if (text(was[item]) !== text(value)) jobs.push(['lms_save_progress', { in_class: c.id, in_item: item, p: value }])
    }
    const looked = new Set(old?.seen?.[account.id])
    const ids = (c.seen?.[account.id] ?? []).filter((id) => !looked.has(id))
    if (ids.length) jobs.push(['lms_mark_seen', { in_class: c.id, ids }])
  }
  return jobs
}

/* the server calls that turn a teacher's `before` into `after` */
function changes(before, after) {
  const jobs = []
  let localOnly = 0
  for (const c of after) {
    const old = before.find((x) => x.id === c.id)
    if (old === c) continue
    if (!old || JSON.stringify(details(old)) !== JSON.stringify(details(c))) jobs.push(['lms_save_class', { p: details(c) }])
    const teaching = teachingChange(old, c)
    if (teaching) jobs.push(['lms_save_teaching', { in_class: c.id, p: teaching }])
    if (!old) continue
    if (old.joinCode !== c.joinCode) jobs.push(['lms_new_code', { class_id: c.id }])
    for (const s of c.students) {
      const was = old.students.find((x) => x.id === s.id)
      if (was && was.status !== s.status && onServer(s.id)) jobs.push(['lms_set_enrolment', { class_id: c.id, student_id: s.id, status: s.status }])
      if (!was && !old.requests?.some((r) => r.register === s.register)) localOnly++
    }
    for (const r of c.requests ?? []) {
      const was = old.requests?.find((x) => x.id === r.id)
      if (was?.status === 'pending' && r.status !== 'pending') jobs.push(['lms_decide_request', { request_id: r.id, approve: r.status === 'approved' }])
    }
  }
  for (const old of before) if (!after.some((c) => c.id === old.id)) jobs.push(['lms_delete_class', { class_id: old.id }])
  if (localOnly) toast('Students added here stay in this browser for now. To enrol them for real, share the class code.', 'bad')
  return jobs
}

/* Sends the changes, in order. Resolves to false if the server refused one; the portal then goes back to what is saved. */
export function saveChanges(before, after) {
  if (!online() || account.role === 'admin') return Promise.resolve(true)
  const student = account.role === 'student'
  const jobs = student ? studentChanges(before.classes, after.classes) : changes(before.classes, after.classes)
  if (!student && text(before.holidays) !== text(after.holidays)) jobs.push(['lms_save_holidays', { list: after.holidays }])
  if (!jobs.length) return Promise.resolve(true)
  waiting++
  const done = turn.then(async () => {
    let ok = true
    try {
      for (const [name, args] of jobs) await call(name, args)
    } catch (e) {
      ok = false
      toast(e.message, 'bad')
    }
    waiting--
    if (!student || !ok) await refreshClasses().catch(() => {}) // a student's own progress is already on screen
    return ok
  })
  turn = done
  return done
}
