/* Sample data for the demo portal. Replace with calls in services/studentApi.js once the backend exists. */
export const student = {
  name: 'Aarav Sharma', first: 'Aarav', initials: 'AS', register: 'SC2024CS014',
  programme: 'B.Sc Computer Science', semester: 'Semester 5', section: 'Section A',
  email: 'aarav.sharma@shibhicollege.edu', phone: '98••• ••210', advisor: 'Dr. Meera Iyer',
}

export const courses = [
  { id: 'dsa', name: 'Data Structures', code: 'CS501', teacher: 'Dr. Meera Iyer', type: 'Core', art: 'tree', tone: 'mint', done: 11, total: 16, next: 'Balanced trees', attended: 34, held: 38 },
  { id: 'dbms', name: 'Database Systems', code: 'CS502', teacher: 'Prof. R. Nair', type: 'Core', art: 'database', tone: 'sky', done: 9, total: 14, next: 'Normal forms', attended: 29, held: 36 },
  { id: 'os', name: 'Operating Systems', code: 'CS503', teacher: 'Ms. Thomas', type: 'Core', art: 'chip', tone: 'butter', done: 6, total: 15, next: 'CPU scheduling', attended: 22, held: 32 },
  { id: 'cn', name: 'Computer Networks', code: 'CS504', teacher: 'Dr. Arjun Menon', type: 'Core', art: 'globe', tone: 'lilac', done: 12, total: 14, next: 'Routing', attended: 33, held: 35 },
  { id: 'dm', name: 'Discrete Mathematics', code: 'MA505', teacher: 'Prof. S. Pillai', type: 'Core', art: 'solids', tone: 'sky', done: 14, total: 14, next: 'Revision', attended: 30, held: 34 },
]
export const enrolled = courses.filter((c) => !c.open)
export const percent = (c) => Math.round((c.done / c.total) * 100)

// sample record of each subject's last ten classes, oldest first: P present, A absent
export const recent = { dsa: 'PPPPAPPPPP', dbms: 'PPAPPPAPPP', os: 'PAPPAAPAPP', cn: 'PPPPPPPAPP', dm: 'PPPAPPPPPP' }

export const week = {
  Mon: [['09:00', 'dsa', 'Room 204'], ['10:00', 'dbms', 'Room 204'], ['11:15', 'os', 'Room 108'], ['02:00', 'cn', 'Network lab']],
  Tue: [['09:00', 'os', 'Room 108'], ['10:00', 'dm', 'Room 301'], ['11:15', 'dsa', 'Data lab'], ['02:00', 'dbms', 'Online']],
  Wed: [['09:00', 'cn', 'Room 204'], ['10:00', 'dsa', 'Room 204'], ['11:15', 'dbms', 'Database lab']],
  Thu: [['09:00', 'dm', 'Room 301'], ['10:00', 'os', 'Room 108'], ['11:15', 'cn', 'Room 204'], ['02:00', 'dsa', 'Online']],
  Fri: [['09:00', 'dbms', 'Room 204'], ['10:00', 'cn', 'Room 204'], ['11:15', 'dm', 'Room 301'], ['02:00', 'os', 'Systems lab']],
}

// the demo's moment: late morning on Tuesday 29 December, with the 2 PM class next
export const today = 'Tue'
export const next = '02:00'

export const recordings = [
  { course: 'dsa', title: 'Tree traversals', date: '24 Dec', mins: 52 },
  { course: 'os', title: 'Process synchronisation', date: '23 Dec', mins: 58, missed: true },
  { course: 'dbms', title: 'SQL joins', date: '22 Dec', mins: 47 },
  { course: 'cn', title: 'Subnetting', date: '21 Dec', mins: 55 },
]

export const events = [
  ['1 Jan', 'New Year holiday', 'Holiday'],
  ['4 Jan', 'Internal assessment 2 begins', 'Exam'],
  ['8 Jan', 'Database Systems 09:00 class moved to 02:00', 'Change'],
  ['14 Jan', 'Pongal holidays (to 16 Jan)', 'Holiday'],
  ['22 Jan', 'Tech symposium', 'Event'],
]

// marks, syllabus and pattern are sample values until the college publishes real ones
export const exams = [
  {
    course: 'dsa', title: 'Internal assessment 2', date: '2027-01-04', when: 'Mon 4 Jan, 10:00 AM', ends: '11:30 AM', report: '9:40 AM', mins: 90, marks: 50, where: 'Hall B, seat 27',
    syllabus: [['Unit 3', 'Binary search trees and AVL rotations'], ['Unit 4', 'Heaps and priority queues'], ['Unit 5', 'Graph traversal: BFS and DFS']],
    pattern: [['Part A', '10 short answers, 2 marks each'], ['Part B', '3 long answers, 10 marks each']],
  },
  {
    course: 'dbms', title: 'Internal assessment 2', date: '2027-01-05', when: 'Tue 5 Jan, 10:00 AM', ends: '11:30 AM', report: '9:40 AM', mins: 90, marks: 50, where: 'Hall B, seat 27',
    syllabus: [['Unit 3', 'ER modelling and relational mapping'], ['Unit 4', 'SQL joins and nested queries'], ['Unit 5', 'Normalisation up to BCNF']],
    pattern: [['Part A', '10 short answers, 2 marks each'], ['Part B', '3 long answers, 10 marks each']],
  },
  {
    course: 'os', title: 'Online MCQ test', date: '2027-01-07', when: 'Thu 7 Jan, 4:00 PM', ends: '4:30 PM', report: '3:50 PM', mins: 30, marks: 20, where: 'Online, one attempt',
    syllabus: [['Unit 3', 'CPU scheduling algorithms'], ['Unit 4', 'Deadlocks and the banker\u2019s algorithm']],
    pattern: [['Questions', '20 multiple choice, 1 mark each'], ['Attempts', 'One, submitted when time ends']],
  },
]

export const quiz = [
  { q: 'Which structure gives first-in, first-out order?', options: ['Stack', 'Queue', 'Heap', 'Set'], answer: 1 },
  { q: 'What is the worst-case search time in a balanced binary search tree?', options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'], answer: 2 },
  { q: 'Which key uniquely identifies a row in a table?', options: ['Primary key', 'Foreign key', 'Index', 'View'], answer: 0 },
]

// parts and class averages are sample values; parts add up to the internal mark
export const parts = [['Tests', 25], ['Assignments', 15], ['Quizzes', 10]]
export const results = [
  { course: 'dsa', internal: 44, max: 50, grade: 'A+', split: [22, 13, 9], average: 36 },
  { course: 'dbms', internal: 41, max: 50, grade: 'A', split: [20, 13, 8], average: 34 },
  { course: 'os', internal: 34, max: 50, grade: 'B+', split: [16, 11, 7], average: 33 },
  { course: 'cn', internal: 46, max: 50, grade: 'O', split: [23, 14, 9], average: 37 },
  { course: 'dm', internal: 43, max: 50, grade: 'A', split: [22, 13, 8], average: 35 },
]
export const sgpa = [['Sem 1', 7.9], ['Sem 2', 8.1], ['Sem 3', 8.4], ['Sem 4', 8.6]]

export const notices = [
  { id: 1, title: 'Database Systems class moved', body: 'Friday 8 January, 09:00 class is now at 02:00 PM.', time: '1h ago' },
  { id: 2, title: 'Assignment marked', body: 'Graph theory problem set: 18 out of 20.', time: 'Yesterday' },
]

export const fees = {
  due: {
    title: 'Semester 5 exam fee', amount: 1850, by: 'Thu 31 Dec', left: '2 days left',
    lines: [['Exam papers', '5 papers at ₹350', 1750], ['Mark statement', 'Semester 5', 100]],
  },
  paid: [['Semester 5 tuition fee', 28500, '12 July'], ['Library and lab fee', 3200, '12 July'], ['Semester 4 exam fee', 1850, '3 April']],
}

export const certificates = [
  { title: 'Python Programming', date: 'Completed May 2026', id: 'LRN-2026-0412' },
  { title: 'Data Analysis', date: 'Completed October 2026', id: 'LRN-2026-0633' },
]
