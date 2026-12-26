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
  { id: 'web', name: 'Web Development', code: 'EL511', teacher: 'Ms. Kavya Rao', type: 'Elective', art: 'browser', tone: 'mint', done: 0, total: 12, open: true, starts: '11 January' },
  { id: 'eng', name: 'Professional English', code: 'EL512', teacher: 'Mr. David Paul', type: 'Elective', art: 'speech', tone: 'butter', done: 0, total: 8, open: true, starts: '18 January' },
]
export const enrolled = courses.filter((c) => !c.open)
export const percent = (c) => Math.round((c.done / c.total) * 100)
export const attendance = (c) => Math.round((c.attended / c.held) * 100)
export const overall = Math.round((enrolled.reduce((n, c) => n + c.attended, 0) / enrolled.reduce((n, c) => n + c.held, 0)) * 100)

export const week = {
  Mon: [['09:00', 'dsa', 'Room 204'], ['10:00', 'dbms', 'Room 204'], ['11:15', 'os', 'Room 108'], ['02:00', 'cn', 'Network lab']],
  Tue: [['09:00', 'os', 'Room 108'], ['10:00', 'dm', 'Room 301'], ['11:15', 'dsa', 'Data lab'], ['02:00', 'dbms', 'Online']],
  Wed: [['09:00', 'cn', 'Room 204'], ['10:00', 'dsa', 'Room 204'], ['11:15', 'dbms', 'Database lab']],
  Thu: [['09:00', 'dm', 'Room 301'], ['10:00', 'os', 'Room 108'], ['11:15', 'cn', 'Room 204'], ['02:00', 'dsa', 'Online']],
  Fri: [['09:00', 'dbms', 'Room 204'], ['10:00', 'cn', 'Room 204'], ['11:15', 'dm', 'Room 301'], ['02:00', 'os', 'Systems lab']],
}

export const events = [
  ['1 Jan', 'New Year holiday', 'Holiday'],
  ['4 Jan', 'Internal assessment 2 begins', 'Exam'],
  ['8 Jan', 'Database Systems 09:00 class moved to 02:00', 'Change'],
  ['14 Jan', 'Pongal holidays (to 16 Jan)', 'Holiday'],
  ['22 Jan', 'Tech symposium', 'Event'],
]

export const assignments = [
  { id: 1, course: 'dsa', title: 'AVL tree implementation', due: 'Tomorrow, 11:59 PM', status: 'due', marks: 20, brief: 'Implement insert and delete with rotations. Upload your source file and a short report.' },
  { id: 2, course: 'dbms', title: 'ER diagram for a library', due: 'Tue 29 Dec, 5:00 PM', status: 'due', marks: 10, brief: 'Draw the ER diagram and convert it to relational tables.' },
  { id: 3, course: 'os', title: 'Scheduling algorithms worksheet', due: 'Sat 2 Jan, 5:00 PM', status: 'due', marks: 15, brief: 'Work out waiting and turnaround times for the four given process sets.' },
  { id: 4, course: 'cn', title: 'Subnetting exercise', due: 'Submitted 22 Dec', status: 'submitted', marks: 10, brief: 'Waiting for your teacher to mark it.' },
  { id: 5, course: 'dm', title: 'Graph theory problem set', due: 'Marked 18 Dec', status: 'marked', marks: 20, score: 18, brief: 'Clear proofs. In question 4, state the base case before the induction step.' },
  { id: 6, course: 'dbms', title: 'SQL query practice', due: 'Marked 11 Dec', status: 'marked', marks: 10, score: 9, brief: 'Good joins. Use an index hint only where the question asks for it.' },
]

export const exams = [
  { course: 'dsa', title: 'Internal assessment 2', when: 'Mon 4 Jan, 10:00 AM', mins: 90, where: 'Hall B, seat 27' },
  { course: 'dbms', title: 'Internal assessment 2', when: 'Tue 5 Jan, 10:00 AM', mins: 90, where: 'Hall B, seat 27' },
  { course: 'os', title: 'Online MCQ test', when: 'Thu 7 Jan, 4:00 PM', mins: 30, where: 'Online, one attempt' },
]

export const quiz = [
  { q: 'Which structure gives first-in, first-out order?', options: ['Stack', 'Queue', 'Heap', 'Set'], answer: 1 },
  { q: 'What is the worst-case search time in a balanced binary search tree?', options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'], answer: 2 },
  { q: 'Which key uniquely identifies a row in a table?', options: ['Primary key', 'Foreign key', 'Index', 'View'], answer: 0 },
]

export const results = [
  { course: 'dsa', internal: 44, max: 50, grade: 'A+' },
  { course: 'dbms', internal: 41, max: 50, grade: 'A' },
  { course: 'os', internal: 34, max: 50, grade: 'B+' },
  { course: 'cn', internal: 46, max: 50, grade: 'O' },
  { course: 'dm', internal: 43, max: 50, grade: 'A' },
]
export const sgpa = [['Sem 1', 7.9], ['Sem 2', 8.1], ['Sem 3', 8.4], ['Sem 4', 8.6]]

export const notices = [
  { id: 1, title: 'Database Systems class moved', body: 'Friday 8 January, 09:00 class is now at 02:00 PM.', time: '1h ago' },
  { id: 2, title: 'Assignment marked', body: 'Graph theory problem set: 18 out of 20.', time: 'Yesterday' },
  { id: 3, title: 'Attendance shortage', body: 'Operating Systems is below 75%.', time: '2 days ago' },
]

export const threads = [
  { id: 'iyer', with: 'Dr. Meera Iyer', about: 'Data Structures', messages: [['them', 'Your report can include a diagram of each rotation.'], ['me', 'Thank you, ma’am. Is a two page limit fine?'], ['them', 'Yes, two pages is enough.']] },
  { id: 'nair', with: 'Prof. R. Nair', about: 'Database Systems', messages: [['them', 'Lab records are due before the internal assessment.']] },
  { id: 'class', with: 'CS Section A forum', about: 'Class discussion', messages: [['them', 'Sana: Is chapter 5 part of the unit test?'], ['them', 'Ms. Thomas: Only the first two sections.']] },
]

export const fees = {
  due: { title: 'Semester 5 exam fee', amount: 1850, by: '31 December' },
  paid: [['Semester 5 tuition fee', 28500, '12 July'], ['Library and lab fee', 3200, '12 July'], ['Semester 4 exam fee', 1850, '3 April']],
}

export const certificates = [
  { title: 'Python Programming', date: 'Completed May 2026', id: 'LRN-2026-0412' },
  { title: 'Data Analysis', date: 'Completed October 2026', id: 'LRN-2026-0633' },
]
