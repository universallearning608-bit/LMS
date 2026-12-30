/* Sample data, so every screen has something on it the first time. All people are made up. */
const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }

const names = ['Aarav Sharma', 'Diya Menon', 'Kabir Singh', 'Ananya Iyer', 'Rohan Das', 'Sneha Pillai', 'Vikram Rao', 'Meena Joseph']
const students = names.map((name, i) => ({ id: `s${i + 1}`, name, register: `SC2024CS0${14 + i}`, email: `${name.toLowerCase().replace(' ', '.')}@shibhicollege.edu`, phone: '', status: 'active' }))

export const sampleBank = [
  { id: 'q1', subject: 'Data Structures', topic: 'Trees', type: 'mcq', text: 'What is the worst-case search time in a balanced binary search tree?', options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'], answer: 2, marks: 2, level: 'Easy' },
  { id: 'q2', subject: 'Data Structures', topic: 'Queues', type: 'mcq', text: 'Which structure gives first-in, first-out order?', options: ['Stack', 'Queue', 'Heap', 'Set'], answer: 1, marks: 2, level: 'Easy' },
  { id: 'q3', subject: 'Data Structures', topic: 'Heaps', type: 'mcq', text: 'Where is the largest key in a max-heap?', options: ['At a leaf', 'At the root', 'In the left subtree', 'In the last position'], answer: 1, marks: 2, level: 'Easy' },
  { id: 'q4', subject: 'Data Structures', topic: 'Trees', type: 'written', text: 'Explain a left-right rotation in an AVL tree with an example.', options: [], answer: null, marks: 6, level: 'Medium' },
]

const marks = (absent) => Object.fromEntries(students.map((s) => [s.id, absent.includes(s.id) ? 'A' : 'P']))

export function seed() {
  const dsa = {
    id: 'dsa-a', name: 'CSE III Year – Section B', subject: 'Data Structures', code: 'CS501', campus: 'Main campus', department: 'Computer Science', programme: 'B.Tech CSE', year: 'Third Year', semester: '5', section: 'B',
    status: 'published', joinCode: 'DSA5AX', selfEnrol: true, tone: 'mint', storageMB: 500, maxFileMB: 25,
    rules: { shortage: 75, pass: 50, weights: { assignment: 40, exam: 60, attendance: 0 }, released: false },
    students: structuredClone(students),
    modules: [
      { id: 'm1', title: 'Arrays and linked lists', week: 'Week 1', published: true, taught: true, requires: '', items: [{ id: 'i1', type: 'note', title: 'Reading list', text: 'Chapters 1 and 2 of the course text.' }] },
      { id: 'm2', title: 'Balanced trees', week: 'Week 2', published: true, taught: false, requires: 'm1', items: [] },
    ],
    sessions: [
      { id: 'c1', date: day(-14), start: '09:00', end: '10:00', room: 'Room 301', type: 'Lecture', delivery: 'In-person', notes: '', title: 'Linked lists', link: '', recording: '', status: 'scheduled', substitute: '', marks: marks(['s3']) },
      { id: 'c2', date: day(-7), start: '09:00', title: 'Binary search trees', type: 'Lecture', delivery: 'In-person', end: '10:00', room: 'Room 301', notes: '', link: '', recording: '', status: 'scheduled', substitute: '', marks: marks(['s3', 's5']) },
      { id: 'c3', date: day(-3), start: '14:00', end: '15:00', type: 'Practical', delivery: 'In-person', room: 'Lab 2', notes: '', title: 'Tree traversals', link: '', recording: '', status: 'scheduled', substitute: '', marks: marks(['s5']) },
      { id: 'c4', date: day(2), start: '14:00', end: '15:00', type: 'Tutorial', delivery: 'Online', room: '', notes: '', title: 'AVL rotations', link: 'https://meet.example.com/dsa-b', recording: '', status: 'scheduled', substitute: '', marks: {} },
    ],
    assignments: [
      { id: 'a1', title: 'AVL tree implementation', brief: 'Implement insert and delete with rotations.', due: `${day(5)}T23:59`, max: 20, published: true, allowLate: true, plagiarism: false, rubric: [{ id: 'r1', name: 'Correct rotations', max: 12 }, { id: 'r2', name: 'Report', max: 8 }],
        work: { s1: { at: `${day(-1)}T18:20`, marks: null, feedback: '' }, s2: { at: `${day(-2)}T11:05`, marks: 17, feedback: 'Clean code. Add a test for deletion.', scores: { r1: 11, r2: 6 } }, s4: { at: `${day(-1)}T20:40`, marks: null, feedback: '' } } },
    ],
    exams: [
      { id: 'e1', title: 'Unit 1 quiz', start: `${day(-5)}T10:00`, duration: 30, attempts: 1, shuffle: true, shuffleOptions: true, published: true, questions: structuredClone(sampleBank),
        work: Object.fromEntries(students.map((s, i) => [s.id, { answers: { q1: i % 3 === 2 ? 1 : 2, q2: 1, q3: i % 4 === 2 ? 0 : 1, q4: 'A right rotation follows a left rotation on the child.' }, manual: i === 0 ? {} : { q4: i === 2 ? 1 : 3 + (i % 4) } }])) },
    ],
    posts: [
      { id: 'p1', type: 'announcement', title: 'Thursday tutorial moves online', body: 'The join link is on the timetable.', by: 'Dr. Meera Iyer', at: `${day(-2)}T16:00`, pinned: true, locked: false, replies: [] },
      { id: 'p2', type: 'discussion', title: 'When is a rotation needed?', body: 'I am unsure when the balance factor triggers a double rotation.', by: 'Diya Menon', at: `${day(-1)}T19:30`, pinned: false, locked: false, replies: [] },
    ],
    reviews: [{ id: 'v1', sid: 's3', item: 'e1', reason: 'Please check question 4 again.', status: 'open', note: '' }],
    moderation: {}, log: [],
  }
  return {
    classes: [dsa],
    bank: structuredClone(sampleBank),
    threads: { s1: [{ from: 'them', text: 'Is a two page limit fine for the report, ma’am?', at: `${day(-1)}T17:10` }] },
    holidays: [{ id: 'h1', date: day(3), title: 'New Year holiday' }],
    me: {}, // date -> {in, out, status, note}
  }
}

/* two more classes, announcements and questions, so every module has something to show */
export function moreSample() {
  const dsaStudents = seed().classes[0].students
  const networks = ['Aditi Kulkarni', 'Bharat Iyer', 'Charu Mehta', 'Dev Malhotra', 'Esha Pillai', 'Gautam Reddy', 'Hina Qureshi', 'Imran Shaikh']
  const people = [['Farhan Ali', 'Gayathri N', 'Harish Kumar', 'Ishita Bose', 'Joel Mathew', 'Lakshmi Devi', 'Naveen Raj', 'Pooja Hegde', 'Rahul Verma', 'Sana Sheikh'], ['Tanvi Shah', 'Uday Menon', 'Varsha Rao', 'Yusuf Khan', 'Zara Thomas', 'Aditya Nair', 'Bhavna Jain', 'Chirag Patel']]
  const make = (list, prefix, start) => list.map((name, i) => ({ id: `${prefix}${i + 1}`, name, register: `${start + i}`, email: `${name.toLowerCase().replace(' ', '.')}@shibhicollege.edu`, phone: '', status: 'active', invite: { status: i === list.length - 1 ? 'Failed' : 'Sent', at: '' } }))

  const build = ({ id, subject, code, name, year, semester, section, tone, students, start, end, room, offsets, scores }) => {
    const sessions = offsets.map((o, n) => ({ id: `${id}-c${n}`, date: day(o), start, end, room, type: n % 3 === 2 ? 'Practical' : 'Lecture', delivery: 'In-person', notes: '', title: `${subject}: unit ${Math.floor(n / 2) + 1}`, link: '', recording: '', status: 'scheduled', substitute: '', marks: o > 0 ? {} : Object.fromEntries(students.map((s, i) => [s.id, (i + n) % (i === 2 ? 2 : 9) === 0 ? 'A' : (i + n) % 11 === 5 ? 'L' : 'P'])) }))
    const questions = [
      { id: `${id}-q1`, subject, topic: 'Basics', type: 'mcq', text: `Which statement about ${subject.toLowerCase()} is correct?`, options: ['It manages resources', 'It is only theory', 'It has no standards', 'None of these'], answer: 0, marks: 5, level: 'Easy' },
      { id: `${id}-q2`, subject, topic: 'Basics', type: 'tf', text: 'A clear design reduces later rework.', options: ['True', 'False'], answer: 0, marks: 5, level: 'Easy' },
    ]
    return {
      id, name, subject, code, campus: 'Main campus', department: 'Computer Science', programme: 'B.Tech CSE', year, semester, section,
      status: 'published', joinCode: code.replace('CS', 'JN') + section, selfEnrol: false, tone, storageMB: 500, maxFileMB: 25,
      rules: { shortage: 75, pass: 50, weights: { assignment: 40, exam: 60, attendance: 0 }, released: false },
      students,
      modules: [{ id: `${id}-m1`, title: 'Introduction', week: 'Week 1', published: true, taught: true, requires: '', items: [{ id: `${id}-i1`, type: 'link', title: 'Course outline', url: 'https://example.com/outline' }] }, { id: `${id}-m2`, title: 'Core concepts', week: 'Week 2', published: true, taught: false, requires: '', items: [] }],
      sessions,
      assignments: [{ id: `${id}-a1`, title: `${subject} problem set`, brief: 'Answer all questions and show your working.', due: `${day(-4)}T23:59`, max: 20, published: true, allowLate: false, plagiarism: false, rubric: [], work: Object.fromEntries(students.slice(0, -1).map((s, i) => [s.id, { at: `${day(-5)}T17:00`, marks: scores[i % scores.length], feedback: 'Checked.', files: ['answers.pdf'] }])) }],
      exams: [{ id: `${id}-e1`, title: 'Class test 1', start: `${day(-9)}T10:00`, duration: 20, attempts: 1, shuffle: true, shuffleOptions: false, published: true, questions, work: Object.fromEntries(students.map((s, i) => [s.id, { answers: { [`${id}-q1`]: i % 4 === 1 ? 2 : 0, [`${id}-q2`]: i % 5 === 2 ? 1 : 0 }, manual: {} }])) },
        { id: `${id}-e2`, title: `${subject} unit 2 quiz`, start: `${day(offsets.at(-1))}T${start}`, end: `${day(offsets.at(-1))}T${end}`, duration: 20, attempts: 1, shuffle: true, shuffleOptions: false, published: true, publishAt: `${day(1)}T09:00`, questions, work: {} }],
      posts: [{ id: `${id}-p1`, type: 'announcement', title: 'Examination timetable released', body: 'The internal assessment timetable is on the notice board.', by: 'Dr. Meera Iyer', at: `${day(-3)}T10:00`, pinned: false, locked: false, replies: [] },
        { id: `${id}-p2`, type: 'discussion', title: `Doubt in ${subject} unit 2`, body: 'Could you explain the second example once more?', by: students[1].name, at: `${day(-1)}T20:15`, pinned: false, locked: false, replies: [] }],
      reviews: [], moderation: {}, log: [{ at: `${day(-4)}T12:00:00`, text: `Marked ${subject} problem set` }],
    }
  }
  return {
    classes: [
      build({ id: 'dbms-b', subject: 'Database Systems', code: 'CS502', name: 'CSE III Year – Section B', year: 'Third Year', semester: '5', section: 'B', tone: 'sky', students: dsaStudents.map((x) => ({ ...x, invite: { status: 'Sent', at: '' } })), start: '11:00', end: '12:00', room: 'Room 204', offsets: [-13, -6, 1, 8], scores: [16, 19, 11, 14, 8] }),
      build({ id: 'os-b', subject: 'Operating Systems', code: 'CS303', name: 'CSE II Year – Section A', year: 'Second Year', semester: '3', section: 'A', tone: 'butter', students: make(people[0], 'o', 2026101), start: '10:00', end: '11:00', room: 'Room 108', offsets: [-15, -8, -1, 6], scores: [18, 15, 9, 12, 17] }),
      build({ id: 'cn-a', subject: 'Computer Networks', code: 'CS504', name: 'CSE III Year – Section A', year: 'Third Year', semester: '5', section: 'A', tone: 'lilac', students: make(networks, 'n', 2024301), start: '15:00', end: '16:00', room: 'Network lab', offsets: [-12, -5, 2, 9], scores: [17, 13, 15, 10, 19] }),
    ],
    threads: { o2: [{ from: 'them', text: 'Ma’am, will the lab record be checked this week?', at: `${day(-1)}T15:30` }] },
  }
}
