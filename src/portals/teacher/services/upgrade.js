/* Brings saved data up to the current shape without losing anything the teacher has entered.
   The student portal reads this data too, so existing field names must not change. */
import { educators, faculty, tenant } from './tenant'
import { addContentBank } from '../../../contentbank/sample'
import { moreSample } from './seed'
import { demoClasses } from './demoClasses'
import { years } from '../lib/classes'
import { addAnnouncements } from '../../../announcements/sample'
import { addChats } from '../../../messaging/sample'
import { addContent } from '../../../content/sample'
import { addAttendance } from '../components/attendance/sample'
import { addAssignments } from '../../../assignments/sample'
import { addAssessments } from '../../../assessments/sample'
import { addCurricula, addOutcomeMapping } from '../../../curriculum/sample'
import { addTeaching } from '../../../teaching/sample'

export const VERSION = 3

const isoDay = (d) => d.toLocaleDateString('en-CA')
const plus = (start, minutes) => { const m = Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5)) + minutes; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }

/* version 3: a class no longer holds meeting times or links. Those become dated timetable sessions. */
function toAcademic(data) {
  for (const c of data.classes) {
    const old = c.name.match(/^(.*) year, Section (\w+)$/)
    if (old) c.name = `${old[1]} Year – Section ${old[2]}`
    if (c.id === 'dsa-a' && c.name === 'CSE III Year – Section A') Object.assign(c, { name: 'CSE III Year – Section B', section: 'B' })
    if (['dsa-a', 'os-b', 'dbms-b'].includes(c.id) && c.programme === 'B.Sc Computer Science') c.programme = 'B.Tech CSE'
    c.year ??= years[Math.min(3, Math.max(0, Math.ceil(Number(c.semester || 1) / 2) - 1))]
    c.expected ??= c.students.length || c.capacity
    const taken = new Set(c.sessions.map((s) => s.date + s.start))
    for (const slot of c.slots ?? []) {
      for (let i = 0; i < 28; i++) {
        const d = new Date(); d.setDate(d.getDate() + i)
        const date = isoDay(d)
        if (d.toLocaleDateString('en-GB', { weekday: 'short' }) === slot.day && !taken.has(date + slot.start)) {
          taken.add(date + slot.start)
          c.sessions.push({ id: `${slot.id}-${date}`, seriesId: slot.id, date, start: slot.start, end: slot.end, room: slot.room === 'Online' ? '' : slot.room, delivery: slot.room === 'Online' ? 'Online' : 'In-person', title: '', recording: '', substitute: '', status: 'scheduled', marks: {} })
        }
      }
    }
    for (const s of c.sessions) {
      s.end ??= plus(s.start, c.duration || 60)
      s.delivery ??= !s.mode || s.mode === 'Classroom' ? 'In-person' : 'Online'
      s.type ??= 'Lecture'
      s.room ??= s.delivery === 'In-person' ? c.room || '' : ''
      s.link = s.link || (s.delivery === 'In-person' ? '' : c.meetingLink || '')
      s.notes ??= ''
      delete s.mode
    }
    for (const key of ['slots', 'meetingLink', 'duration', 'room', 'startDate', 'endDate']) delete c[key]
  }
}

/* Testing moved to Quizzes and exams. Tests made under Course materials are kept aside in cls.oldTests, not deleted. */
function setAsideTests(data) {
  for (const c of data.classes) {
    const gone = c.modules.flatMap((m) => m.items.filter((i) => i.type === 'test'))
    if (!gone.length) continue
    c.oldTests = [...(c.oldTests ?? []), ...gone]
    for (const m of c.modules) m.items = m.items.filter((i) => i.type !== 'test').map((i) => (gone.some((g) => g.id === i.requires) ? { ...i, requires: '' } : i))
  }
}

export function upgrade(data) {
  /* classes saved while the form had a teacher picker belong to the teacher who made them */
  for (const c of data.classes) if ('subjectTeacherId' in c) { c.facultyId = faculty.id; delete c.subjectTeacherId; delete c.coFaculty }
  if (data.version !== VERSION) toVersion(data)
  /* learning content and progress arrived after version 3, without changing anything older */
  if (!data.lms) { addContent(data); data.lms = 1 }
  if (!data.assess) { addAssessments(data); data.assess = 1 }
  if (!data.noTests) { setAsideTests(data); data.noTests = 1 }
  if (!data.tasks) { addAssignments(data); data.tasks = 1 }
  if (!data.att) { addAttendance(data); data.att = 1 }
  if (!data.ann) { addAnnouncements(data); data.ann = 1 }
  if (!data.chat) { addChats(data); data.chat = 1 }
  if (!data.curr) { addCurricula(data); data.curr = 1 }
  /* CLOs, programme outcomes and several documents per curriculum */
  if (!data.obe) { addOutcomeMapping(data); data.obe = 1 }
  if (!data.teach) { addTeaching(data); data.teach = 1 }
  /* the Content Bank; questions already in the bank become this teacher's, private */
  if (!data.cbank) { addContentBank(data, { faculty, tenant, educators }); data.cbank = 1 }
  if (!data.grading) { addGrading(data); data.grading = 1 }
  /* five dummy classes for trying out the student's Classes page */
  if (data.demo5 !== 2) { data.classes = [...data.classes.filter((c) => !c.id.startsWith('demo-')), ...demoClasses()]; data.demo5 = 2 }
  return data
}

/* Late rules, exam controls, activity logs, mark history and reusable rubrics. Only missing fields are filled in. */
function addGrading(data) {
  const level = (id, name, points, description) => ({ id, name, points, description })
  const levels = (max) => [level('l1', 'Excellent', max, 'Complete and well argued.'), level('l2', 'Good', Math.round(max * 7) / 10, 'Mostly complete.'), level('l3', 'Needs work', Math.round(max * 4) / 10, 'Key points are missing.')]
  data.rubrics ??= [{ id: 'rt-report', name: 'Written report', criteria: [{ id: 'c1', name: 'Understanding', max: 10, levels: levels(10) }, { id: 'c2', name: 'Examples', max: 5, levels: levels(5) }, { id: 'c3', name: 'Presentation', max: 5, levels: levels(5) }] }]
  for (const c of data.classes) {
    c.adjust ??= {}
    c.history ??= []
    for (const a of c.assignments) {
      a.ext ??= {}
      a.cutoff ??= ''
      a.grace ??= 0
      a.penalty ??= 0
      a.penaltyPer ??= 'day'
      if (a.id === 'as-case') for (const r of a.rubric ?? []) if (!r.levels?.length) r.levels = levels(r.max)
      if (a.id === 'as-lab' && !a.penalty) Object.assign(a, { grace: 2, penalty: 10 })
    }
    for (const e of c.exams) {
      e.allowResume ??= true
      e.maxResumes ??= 3
      e.noBack ??= false
      e.code ??= e.id === 'as-mid' ? 'DSA4MID' : ''
      e.pools ??= []
      e.events ??= {}
      e.extra ??= {}
      e.until ??= {}
    }
  }
}

function toVersion(data) {
  const have = new Set(data.classes.map((c) => c.id))
  const extra = moreSample()
  data.classes.push(...extra.classes.filter((c) => !have.has(c.id)))
  for (const c of data.classes) {
    Object.assign(c, { institutionId: c.institutionId ?? tenant.id, facultyId: c.facultyId ?? faculty.id, academicYear: c.academicYear ?? tenant.academicYear, description: c.description ?? '', duration: c.duration ?? 60, capacity: c.capacity ?? 60, room: c.room ?? c.slots?.[0]?.room ?? '', meetingLink: c.meetingLink ?? '', startDate: c.startDate ?? '2026-11-02', endDate: c.endDate ?? '2027-04-30' })
    for (const s of c.students) {
      s.department ??= c.department
      s.programme ??= c.programme
      s.semester ??= c.semester
      s.invite ??= { status: 'Sent', at: '' }
    }
    for (const a of c.assignments) Object.assign(a, { publishAt: a.publishAt ?? '', types: a.types ?? ['File upload'], multiple: a.multiple ?? false, refs: a.refs ?? [], gradesPublished: a.gradesPublished ?? false })
    for (const e of c.exams) Object.assign(e, { kind: e.kind ?? 'Quiz', publishAt: e.publishAt ?? '', end: e.end ?? `${e.start.slice(0, 10)}T23:59` })
    for (const p of c.posts) {
      p.publishAt ??= ''
      p.priority ??= 'Normal'
      p.attachments ??= []
      p.group ??= p.id
      p.resolved ??= false
    }
  }
  data.profile ??= { phone: '98••• ••432', office: 'Block A, Room 112', prefs: { submissions: true, queries: true, attendance: true, digest: false } }
  data.leaves ??= []
  data.templates ??= [{ id: 'tpl1', title: 'Lecture week', items: ['Lecture slides', 'Reading list', 'Practice questions'] }]
  Object.assign(data.threads, { ...extra.threads, ...data.threads })
  toAcademic(data)
  data.version = VERSION
}
