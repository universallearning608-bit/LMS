/* Enrolment states. Only 'active' students are on the roster; every other state keeps their records. */
import { directory } from '../services/directory'
import { confirm } from '../services/notify'
import { classTitle } from './classes'
import { active } from './grades'

export const ENROLMENT = { active: ['Active', 'good'], inactive: ['Inactive', 'warn'], withdrawn: ['Transferred or withdrawn', 'plain'], removed: ['Removed', 'bad'] }
export const pendingInvite = (s) => s.status === 'active' && s.invite?.status !== 'Sent'
/* anything that would be lost if the class were deleted */
export const hasRecords = (c) => c.students.length > 0 || c.assignments.length > 0 || c.exams.length > 0 || c.sessions.some((s) => Object.keys(s.marks).length)

export function summary(classes) {
  const open = classes.filter((c) => c.status !== 'archived')
  return [
    ['Total students', [...directory(classes).values()].filter((a) => a.classes.some((x) => x.record.status !== 'removed')).length],
    ['Active enrolments', open.reduce((n, c) => n + active(c).length, 0)],
    ['Pending invitations', open.reduce((n, c) => n + c.students.filter(pendingInvite).length, 0)],
    ['Active classes', open.length],
    ['Archived classes', classes.length - open.length],
  ]
}

/* Archiving only changes the status, so every record stays. The earlier status comes back on restore. */
export const archive = (c) => { c.statusBefore = c.status; c.status = 'archived'; c.archivedAt = new Date().toISOString() }
export const restore = (c) => { c.status = c.statusBefore ?? 'draft'; delete c.statusBefore; delete c.archivedAt }
export const askArchive = (c) => confirm(`Archive ${classTitle(c)}?`, 'It leaves your class selectors and students no longer see it. Attendance, grades, assignments, exams and student history are kept, and you can restore it.', 'Archive')
/* "2026-27" becomes "2027-28" */
export const nextYear = (v) => v.replace(/\d+/g, (n) => String(Number(n) + 1).padStart(n.length, '0'))
export const seatsLeft = (c) => c.capacity - active(c).length
