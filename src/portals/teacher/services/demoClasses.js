/* Five made-up classes so the student's Classes page can be seen with a full term. Delete this file and
   its lines in upgrade.js once real classes arrive. The student pages read the signed-in teacher's
   classes, so these are owned by that account (and listed in its portal); educatorId names who teaches. */
import { faculty, tenant } from './tenant'

const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }
const student = { id: 's1', name: 'Aarav Sharma', register: 'SC2024CS014', email: 'aarav.sharma@shibhicollege.edu', phone: '', status: 'active' }

/* subject, code, tone, teacher, time, room, lessons, lessons done, new lessons, classes attended out of 10, days to next lecture */
const list = [
  ['Design and Analysis of Algorithms', 'CS505', 'butter', 'f-rahul', '09:00', '10:00', 'Room 210', ['Growth of functions', 'Divide and conquer', 'Greedy choices', 'Dynamic programming', 'Shortest paths', 'NP completeness'], 3, 1, 9, 1],
  ['Software Engineering', 'CS506', 'lilac', 'f-arjun', '10:00', '11:00', 'Room 112', ['Process models', 'Writing requirements', 'Design patterns', 'Testing basics', 'Release and maintenance'], 4, 0, 8, 2],
  ['Web Technologies', 'CS507', 'mint', 'f-sana', '12:00', '13:00', 'Lab 1', ['How the web works', 'Semantic HTML', 'CSS layout', 'JavaScript essentials', 'Talking to an API', 'Accessibility', 'Deploying a site', 'Performance'], 2, 2, 10, 3],
  ['Machine Learning', 'CS508', 'sky', 'f-nisha', '15:00', '16:00', 'Room 305', ['What models learn', 'Linear regression', 'Classification', 'Judging a model'], 1, 0, 7, 4],
  ['Cloud Computing', 'CS509', 'butter', 'f-arjun', '16:00', '17:00', 'Room 118', ['Service models', 'Virtual machines', 'Containers', 'Storage and networks', 'Cost and security'], 0, 0, 9, 5],
]

export function demoClasses() {
  return list.map(([subject, code, tone, teacher, start, end, room, titles, done, fresh, attended, next]) => {
    const id = `demo-${code.toLowerCase()}`
    const items = titles.map((title, i) => ({ id: `${id}-i${i}`, type: 'note', title, topic: '', status: 'published', publishAt: '', requires: '', html: `<p>Notes for ${title.toLowerCase()}.</p>` }))
    const session = (n, offset, marks) => ({ id: `${id}-c${n}`, date: day(offset), start, end, room, type: 'Lecture', delivery: 'In-person', notes: '', title: '', link: '', recording: '', status: 'scheduled', substitute: '', marks })
    return {
      id, name: 'CSE III Year – Section B', subject, code, campus: 'Main campus', department: 'Computer Science', programme: 'B.Tech CSE', year: 'Third Year', semester: '5', section: 'B',
      academicYear: tenant.academicYear, institutionId: tenant.id, facultyId: faculty.id, educatorId: teacher, description: '', duration: 60, capacity: 60, expected: 1, startDate: '2026-11-02', endDate: '2027-04-30',
      status: 'published', joinCode: code.replace('CS', 'DM'), selfEnrol: false, tone, storageMB: 500, maxFileMB: 25,
      rules: { shortage: 75, pass: 50, weights: { assignment: 40, exam: 60, attendance: 0 }, released: false },
      students: [{ ...student, department: 'Computer Science', programme: 'B.Tech CSE', semester: '5', invite: { status: 'Sent', at: '' } }],
      modules: [{ id: `${id}-m1`, title: 'Course lessons', week: 'Week 1', published: true, taught: true, requires: '', items }],
      sessions: [...Array.from({ length: 10 }, (_, n) => session(n, -(n + 1) * 3, { s1: n < attended ? 'P' : 'A' })), session(10, next, {})],
      progress: { s1: Object.fromEntries(items.slice(0, done).map((x, i) => [x.id, { opened: true, done: true, at: `${day(i - done)}T18:00:00` }])) },
      seen: { s1: items.slice(done, items.length - fresh).map((x) => x.id) },
      assignments: [], exams: [], posts: [], reviews: [], moderation: {}, log: [], adjust: {}, history: [],
    }
  })
}
