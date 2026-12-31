/* Sample institution records for the admin portal. All people are made up.
   Classes the educator portal holds (localStorage `learnivora-faculty-v1`) are read live; the ones
   here belong to the other educators, in the same shape, so every figure is worked out one way. */
import { tenant } from '../../teacher/services/tenant'

export const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }
const at = (offset, time = '10:00') => `${day(offset)}T${time}`

export const DEPARTMENTS = [
  { id: 'd-cs', name: 'Computer Science', code: 'CSE', head: 'f-arjun', status: 'active' },
  { id: 'd-it', name: 'Information Technology', code: 'IT', head: 'f-nisha', status: 'active' },
  { id: 'd-ma', name: 'Mathematics', code: 'MAT', head: 'f-rahul', status: 'active' },
  { id: 'd-ec', name: 'Electronics and Communication', code: 'ECE', head: 'f-kavya', status: 'active' },
]

const educator = (id, name, employeeId, department, designation, joined, extra = {}) => ({
  id, name, employeeId, department, designation, joined, photo: '', employment: 'Full time', role: 'Educator', status: 'active', phone: '98••• ••210',
  email: `${name.replace(/^(Dr|Prof|Ms|Mr)\.\s/, '').toLowerCase().replace(/\s+/g, '.')}@shibhicollege.edu`, ...extra,
})
export const EDUCATORS = () => [
  educator('f-meera', 'Dr. Meera Iyer', 'SC-F-0142', 'Computer Science', 'Associate Professor', '2019-07-15'),
  educator('f-arjun', 'Prof. Arjun Nair', 'SC-F-0088', 'Computer Science', 'Professor', '2015-06-01'),
  educator('f-nisha', 'Dr. Nisha Verma', 'SC-F-0107', 'Information Technology', 'Associate Professor', '2017-08-10'),
  educator('f-rahul', 'Dr. Rahul Bose', 'SC-F-0095', 'Mathematics', 'Professor', '2016-01-18'),
  educator('f-sana', 'Ms. Sana Khan', 'SC-F-0171', 'Computer Science', 'Assistant Professor', '2022-07-04'),
  educator('f-kavya', 'Dr. Kavya Menon', 'SC-F-0119', 'Electronics and Communication', 'Associate Professor', '2018-07-02'),
  educator('f-imran', 'Mr. Imran Qureshi', 'SC-F-0203', 'Information Technology', 'Lecturer', day(-12), { employment: 'Contract' }),
  educator('f-divya', 'Ms. Divya Pillai', 'SC-F-0204', 'Mathematics', 'Assistant Professor', day(-5), { status: 'invited' }),
  educator('f-george', 'Mr. George Thomas', 'SC-F-0064', 'Electronics and Communication', 'Lecturer', '2014-09-09', { status: 'inactive', employment: 'Visiting' }),
]

const FIRST = ['Aditi', 'Akash', 'Bhavya', 'Chetan', 'Deepa', 'Eshan', 'Fatima', 'Gaurav', 'Harini', 'Ishaan', 'Jaya', 'Karthik', 'Lavanya', 'Manoj', 'Neha', 'Om', 'Priya', 'Qadir', 'Ritika', 'Suresh', 'Tanya', 'Uma', 'Vivek', 'Yamini']
const LAST = ['Reddy', 'Kulkarni', 'Banerjee', 'Gill', 'Nambiar', 'Sinha', 'Ahmed', 'Chopra', 'Raman', 'Dutta', 'Mathew', 'Saxena']

/* one group of students shares its subjects, so a student is in several classes */
function cohort(prefix, start, size, department, programme, semester) {
  return Array.from({ length: size }, (_, i) => {
    const name = `${FIRST[(start + i) % FIRST.length]} ${LAST[(start * 3 + i * 5) % LAST.length]}`
    return { id: `${prefix}${i + 1}`, name, register: `SC2024${prefix.toUpperCase()}${String(i + 1).padStart(3, '0')}`, email: `${prefix}${i + 1}.${name.toLowerCase().replace(' ', '.')}@shibhicollege.edu`, phone: '', department, programme, semester, status: 'active', invite: { status: 'Sent', at: '' } }
  })
}

const UNIT = (n, title, topics) => ({ id: `u${n}`, title, hours: '9', clos: [`clo${n}`], topics: topics.map((t, i) => ({ id: `u${n}t${i}`, title: t, subtopics: [], clos: [], subClos: {} })) })
const curriculum = (subject) => ({
  objectives: [`Build a working understanding of ${subject.toLowerCase()}.`, 'Apply the ideas to practical problems.'],
  clos: [{ id: 'clo1', text: `Explain the core concepts of ${subject.toLowerCase()}.`, measure: 'Internal test', bloom: 'Understand' }, { id: 'clo2', text: 'Solve practical problems and justify the approach.', measure: 'Assignment', bloom: 'Apply' }],
  skip: [], own: [], map: {}, plan: [], files: [], reusedFrom: '', assessments: [],
  units: [UNIT(1, 'Foundations', ['Terms and scope', 'Core models']), UNIT(2, 'Methods and applications', ['Standard techniques', 'Case study'])],
})

function makeClass({ id, subject, code, facultyId, department, programme, year, semester, section, students, status = 'published', published = true, start = '09:00', room = 'Room 201', offsets = [-24, -20, -17, -13, -10, -6, -3, 1, 4], base = 14, ability = 0, capacity = 60, created = -120, academicYear = tenant.academicYear, pendingAttendance = 0 }) {
  const end = `${String(Number(start.slice(0, 2)) + 1).padStart(2, '0')}:00`
  const skip = offsets.filter((o) => o < 0).slice(-pendingAttendance || offsets.length + 1)
  const sessions = offsets.map((o, n) => ({
    id: `${id}-s${n}`, date: day(o), start, end, room, type: n % 4 === 3 ? 'Practical' : 'Lecture', delivery: 'In-person', notes: '', title: `${subject}: session ${n + 1}`, link: '', recording: '', status: 'scheduled', substitute: '',
    marks: o >= 0 || (pendingAttendance && skip.includes(o)) ? {} : Object.fromEntries(students.map((s, i) => [s.id, (i * 7 + n * 3) % base === 0 || (i % 9 === 4 && n % 2 === 0) ? 'A' : (i + n) % 13 === 6 ? 'L' : 'P'])),
  }))
  const score = (i, max) => Math.max(0, Math.min(max, Math.round((max * (48 + ((i * 17 + ability) % 47))) / 100)))
  const done = status === 'published' || status === 'completed' || status === 'archived'
  return {
    id, institutionId: tenant.id, facultyId, name: `${programme.replace(/^\S+\s+/, '')} ${year} – Section ${section}`, subject, code, campus: tenant.campuses[0], department, programme, year, semester, section, academicYear,
    description: '', capacity, expected: students.length, status, createdAt: day(created), tone: 'mint', selfEnrol: false, joinCode: id.toUpperCase().slice(0, 6), storageMB: 500, maxFileMB: 25,
    rules: { shortage: 75, pass: 50, weights: { assignment: 40, exam: 60, attendance: 0 }, released: status === 'completed' },
    students, progress: {}, posts: [], reviews: [], moderation: {}, adjust: {}, history: [], log: [],
    modules: published ? [{ id: `${id}-m1`, title: 'Foundations', published: true, taught: true, items: [] }, { id: `${id}-m2`, title: 'Methods and applications', published: true, taught: status === 'completed', items: [] }] : [],
    curriculum: published ? { draft: null, versions: [{ ...curriculum(subject), version: 1, publishedAt: at(created + 5), note: '', academicYear }] } : { draft: done ? curriculum(subject) : null, versions: [] },
    sessions: students.length ? sessions : [],
    assignments: done && students.length ? [{ id: `${id}-a1`, title: `${subject} assignment 1`, brief: '', due: at(-8, '23:59'), max: 20, published: true, publishAt: '', rubric: [], ext: {}, work: Object.fromEntries(students.slice(0, -2).map((s, i) => [s.id, { at: at(-9), marks: pendingAttendance && i % 4 === 0 ? null : score(i, 20), released: true }])) }] : [],
    exams: done && students.length ? [
      { id: `${id}-e1`, kind: 'Exam', title: `${subject} internal test`, start: at(-15), end: at(-15, '12:00'), duration: 90, attempts: 1, published: true, publishAt: '', results: !pendingAttendance, questions: [{ id: 'q', type: 'written', marks: 50, text: 'Internal test paper', options: [] }], events: {}, extra: {}, until: {}, work: Object.fromEntries(students.slice(0, -1).map((s, i) => [s.id, { marks: score(i + 3, 50) }])) },
      ...(status === 'published' ? [{ id: `${id}-e2`, kind: 'Exam', title: `${subject} mid-semester examination`, start: at(6 + (ability % 9), start), end: at(6 + (ability % 9), end), duration: 90, attempts: 1, published: true, publishAt: '', results: false, questions: [{ id: 'q', type: 'written', marks: 50, text: 'Mid-semester paper', options: [] }], events: {}, extra: {}, until: {}, work: {} }] : []),
    ] : [],
  }
}

export function sampleClasses() {
  const it = cohort('it', 0, 18, 'Information Technology', 'B.Tech IT', '5')
  const ec = cohort('ec', 7, 16, 'Electronics and Communication', 'B.Tech ECE', '3')
  const ma = cohort('ma', 13, 14, 'Mathematics', 'B.Sc Mathematics', '1')
  const cs = cohort('cs', 19, 20, 'Computer Science', 'B.Tech CSE', '7')
  const copy = (list) => structuredClone(list)
  const twice = { ...ec[2], id: 'ecx', register: 'SC2024EC903', email: `dup.${ec[2].email}` }
  return [
    makeClass({ id: 'itweb', subject: 'Web Technologies', code: 'IT501', facultyId: 'f-nisha', department: 'Information Technology', programme: 'B.Tech IT', year: 'Third Year', semester: '5', section: 'A', students: copy(it), ability: 11, room: 'Room 105' }),
    makeClass({ id: 'itse', subject: 'Software Engineering', code: 'IT503', facultyId: 'f-imran', department: 'Information Technology', programme: 'B.Tech IT', year: 'Third Year', semester: '5', section: 'A', students: copy(it), ability: 4, start: '11:00', room: 'Room 105', published: false, pendingAttendance: 2, base: 8 }),
    makeClass({ id: 'ecsig', subject: 'Signals and Systems', code: 'EC301', facultyId: 'f-kavya', department: 'Electronics and Communication', programme: 'B.Tech ECE', year: 'Second Year', semester: '3', section: 'A', students: copy(ec), ability: 23, start: '10:00', room: 'ECE Lab', base: 6 }),
    makeClass({ id: 'eccir', subject: 'Circuit Theory', code: 'EC303', facultyId: '', department: 'Electronics and Communication', programme: 'B.Tech ECE', year: 'Second Year', semester: '3', section: 'A', students: [...copy(ec), twice], ability: 8, start: '14:00', room: 'Room 302', offsets: [-21, -14] }),
    makeClass({ id: 'mcalc', subject: 'Calculus', code: 'MA101', facultyId: 'f-rahul', department: 'Mathematics', programme: 'B.Sc Mathematics', year: 'First Year', semester: '1', section: 'A', students: copy(ma), ability: 31, room: 'Room 011' }),
    makeClass({ id: 'mstat', subject: 'Probability and Statistics', code: 'MA105', facultyId: 'f-rahul', department: 'Mathematics', programme: 'B.Sc Mathematics', year: 'First Year', semester: '1', section: 'A', students: copy(ma), ability: 19, start: '12:00', room: 'Room 011', pendingAttendance: 1 }),
    makeClass({ id: 'csml', subject: 'Machine Learning', code: 'CS701', facultyId: 'f-arjun', department: 'Computer Science', programme: 'B.Tech CSE', year: 'Fourth Year', semester: '7', section: 'A', students: copy(cs), ability: 37, start: '14:00', room: 'Room 401' }),
    makeClass({ id: 'cscloud', subject: 'Cloud Computing', code: 'CS705', facultyId: 'f-sana', department: 'Computer Science', programme: 'B.Tech CSE', year: 'Fourth Year', semester: '7', section: 'A', students: [], status: 'published', published: false, created: -9 }),
    makeClass({ id: 'mlin', subject: 'Linear Algebra', code: 'MA103', facultyId: 'f-divya', department: 'Mathematics', programme: 'B.Sc Mathematics', year: 'First Year', semester: '1', section: 'B', students: [], status: 'draft', published: false, created: -3 }),
    makeClass({ id: 'csold', subject: 'Programming in C', code: 'CS101', facultyId: 'f-arjun', department: 'Computer Science', programme: 'B.Tech CSE', year: 'First Year', semester: '2', section: 'A', students: copy(cs), status: 'completed', academicYear: '2025-26', ability: 29, offsets: [-260, -253, -246, -239], created: -360 }),
    makeClass({ id: 'itnet', subject: 'Networking Basics', code: 'IT201', facultyId: 'f-george', department: 'Information Technology', programme: 'B.Tech IT', year: 'Second Year', semester: '3', section: 'A', students: copy(it), status: 'archived', academicYear: '2025-26', ability: 2, offsets: [-300, -293, -286], created: -400 }),
  ]
}

const entry = (i, offset, time, user, action, entity, type) => ({ id: `log${i}`, at: at(offset, time), user, action, entity, type })
export const seedAdmin = () => ({
  version: 1,
  profile: { name: 'Shibhi College', type: 'college', code: 'SC', affiliation: 'State Technical University', established: '2004', principal: 'Dr. Anita Raman', email: 'office@shibhicollege.edu', phone: '044 0000 0000', website: 'https://www.shibhicollege.edu', address: 'College Road, Chennai' },
  departments: structuredClone(DEPARTMENTS),
  programmes: [
    { id: 'p1', name: 'B.Tech CSE', degree: 'B.Tech', department: 'Computer Science', semesters: 8, status: 'active' },
    { id: 'p2', name: 'M.Tech CSE', degree: 'M.Tech', department: 'Computer Science', semesters: 4, status: 'active' },
    { id: 'p3', name: 'BCA', degree: 'BCA', department: 'Computer Science', semesters: 6, status: 'active' },
    { id: 'p4', name: 'B.Tech IT', degree: 'B.Tech', department: 'Information Technology', semesters: 8, status: 'active' },
    { id: 'p5', name: 'B.Sc Mathematics', degree: 'B.Sc', department: 'Mathematics', semesters: 6, status: 'active' },
    { id: 'p6', name: 'B.Tech ECE', degree: 'B.Tech', department: 'Electronics and Communication', semesters: 8, status: 'active' },
  ],
  subjects: [['CS501', 'Data Structures', 'Computer Science'], ['CS502', 'Database Systems', 'Computer Science'], ['CS303', 'Operating Systems', 'Computer Science'], ['CS504', 'Computer Networks', 'Computer Science'], ['CS701', 'Machine Learning', 'Computer Science'], ['IT501', 'Web Technologies', 'Information Technology'], ['MA101', 'Calculus', 'Mathematics'], ['EC301', 'Signals and Systems', 'Electronics and Communication']].map(([code, name, department]) => ({ id: code, code, name, department, status: 'active' })),
  years: [
    { id: 'y1', name: '2025-26', start: '2025-07-01', end: '2026-06-30', status: 'completed' },
    { id: 'y2', name: '2026-27', start: '2026-07-01', end: '2027-06-30', status: 'current' },
  ],
  terms: [
    { id: 't1', name: 'Odd semester 2026', year: '2026-27', start: '2026-07-06', end: '2027-01-15', status: 'current' },
    { id: 't2', name: 'Even semester 2027', year: '2026-27', start: '2027-01-18', end: '2027-06-18', status: 'upcoming' },
  ],
  school: {
    grades: [9, 10, 11, 12].map((n) => ({ id: `g${n}`, name: `Grade ${n}`, sections: 'A, B', status: 'active' })),
    terms: [{ id: 'st1', name: 'Term 1', year: '2026-27', start: '2026-06-08', end: '2026-10-16', status: 'completed' }, { id: 'st2', name: 'Term 2', year: '2026-27', start: '2026-10-26', end: '2027-03-19', status: 'current' }],
    subjects: ['English', 'Mathematics', 'Science', 'Social Studies', 'Computer Science'].map((name, i) => ({ id: `ss${i}`, code: name.slice(0, 3).toUpperCase(), name, status: 'active' })),
  },
  educators: EDUCATORS(),
  staff: [
    { id: 'u1', name: 'Dr. Anita Raman', email: 'anita.raman@shibhicollege.edu', title: 'Principal', role: 'admin', status: 'active' },
    { id: 'u2', name: 'Mr. Suresh Kumar', email: 'suresh.kumar@shibhicollege.edu', title: 'Academic office', role: 'coordinator', status: 'active' },
    { id: 'u3', name: 'Prof. Arjun Nair', email: 'arjun.nair@shibhicollege.edu', title: 'Head, Computer Science', role: 'head', status: 'active' },
    { id: 'u4', name: 'Ms. Latha Krishnan', email: 'latha.krishnan@shibhicollege.edu', title: 'Office assistant', role: 'coordinator', status: 'invited' },
  ],
  permissions: {
    coordinator: { institution: 'view', educators: 'manage', students: 'manage', staff: 'none', classes: 'manage', operations: 'view', announcements: 'manage', reports: 'manage', logs: 'view', billing: 'none', settings: 'none' },
    head: { institution: 'view', educators: 'view', students: 'view', staff: 'none', classes: 'view', operations: 'view', announcements: 'manage', reports: 'view', logs: 'none', billing: 'none', settings: 'none' },
  },
  announcements: [
    { id: 'an1', title: 'Mid-semester examination schedule', body: 'The schedule for all departments is out. Check your class timetable.', priority: 'Important', audience: 'institution', targets: [], publishAt: at(-4, '09:00'), expiry: day(20), status: 'published', files: ['exam-schedule.pdf'] },
    { id: 'an2', title: 'Curriculum submission deadline', body: 'Publish the curriculum for every class before the end of this week.', priority: 'Urgent', audience: 'educators', targets: [], publishAt: at(-1, '11:00'), expiry: day(6), status: 'published', files: [] },
    { id: 'an3', title: 'Library hours during examinations', body: 'The library stays open until 9 pm.', priority: 'Normal', audience: 'students', targets: [], publishAt: at(3, '08:00'), expiry: day(30), status: 'published', files: [] },
  ],
  log: [
    entry(1, -12, '10:15', 'Dr. Anita Raman', 'Added educator', 'Mr. Imran Qureshi', 'Educator'),
    entry(2, -9, '14:02', 'Ms. Sana Khan', 'Created class', 'Cloud Computing', 'Class'),
    entry(3, -5, '09:40', 'Mr. Suresh Kumar', 'Added educator', 'Ms. Divya Pillai', 'Educator'),
    entry(4, -4, '09:00', 'Dr. Anita Raman', 'Published announcement', 'Mid-semester examination schedule', 'Announcement'),
    entry(5, -3, '16:20', 'Ms. Divya Pillai', 'Created class', 'Linear Algebra', 'Class'),
    entry(6, -2, '12:05', 'Dr. Nisha Verma', 'Added students', 'Web Technologies', 'Student'),
    entry(7, -2, '17:30', 'Prof. Arjun Nair', 'Released results', 'Machine Learning internal test', 'Results'),
    entry(8, -1, '11:12', 'Dr. Kavya Menon', 'Submitted attendance', 'Signals and Systems', 'Attendance'),
  ],
  notifications: [],
  imports: [],
  overrides: {}, // admin changes to the sample classes live in `classes`; this holds notes on educator-portal ones
  classes: sampleClasses(),
  history: { enrolment: [['Jul', 61], ['Aug', 82], ['Sep', 94], ['Oct', 101], ['Nov', 104]], performance: [['2024 odd', 64], ['2024 even', 66], ['2025 odd', 67], ['2025 even', 69]] },
  settings: { attendanceThreshold: 75, passMark: 50, emailAlerts: true, weeklyDigest: false, lockResults: true },
  me: { name: 'Dr. Anita Raman', title: 'Principal', email: 'anita.raman@shibhicollege.edu', phone: '98••• ••118', compact: false, alerts: true },
  viewAs: 'admin',
})
