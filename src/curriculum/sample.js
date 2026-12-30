/* Sample curricula, an earlier year's class and join requests. All made up. */
import { faculty, tenant } from '../portals/teacher/services/tenant'
import { docx, xlsx } from '../portals/teacher/lib/office'
import { normalise, publishDoc } from './model'
import { targetsOf } from './obe'

const unit = (id, title, hours, topics) => ({ id, title, hours, topics: topics.map(([t, subtopics = []], i) => ({ id: `${id}-t${i}`, title: t, subtopics })) })

/* sample documents: the text is turned into a real PDF, DOCX or XLSX when opened */
const paper = (id, name, category, sample) => ({ fileId: `sample-${id}`, name, category, sample, size: 1400 + sample.length * 40 })

/* outcomes: [text, measurable outcome, Bloom level] */
function make(key, objectives, outcomes, units) {
  return {
    objectives, units, files: [], reusedFrom: '', skip: [], own: [], map: {},
    clos: outcomes.map(([text, measure, bloom], i) => ({ id: `${key}-c${i + 1}`, text, measure, bloom })),
    plan: units.flatMap((u, n) => u.topics.slice(0, 2).map((t, i) => ({ id: `${key}-p${n}${i}`, week: n * 2 + i + 1, unitId: u.id, topic: t.title, method: i ? 'Practical' : 'Lecture', hours: 4 }))),
    assessments: [['Internal tests', 'Internal test', 25, 'Weeks 6 and 12'], ['Assignments', 'Assignment', 15, 'Through the semester'], ['End-semester exam', 'End-semester exam', 60, 'End of semester']].map(([name, type, weight, when], i) => ({ id: `${key}-a${i}`, name, type, weight, when })),
  }
}

/* [[target ids...], [strength...]] rows of the CLO to PO/PSO matrix */
const matrix = (key, prefix, rows) => Object.fromEntries(rows.map((row, i) => [`${key}-c${i + 1}`, Object.fromEntries(row.map(([t, level]) => [`${t.startsWith('pso') ? prefix[1] : prefix[0]}-${t}`, level]))]))

function dsa() {
  const d = make('dsa',
    ['Choose a data structure that suits a problem', 'Analyse the time and space cost of common operations'],
    [
      ['Implement linked lists, stacks, queues, trees and heaps', 'Write working code for each structure that passes the lab test cases', 'Apply'],
      ['Compare algorithms using asymptotic notation', 'Derive Big-O bounds for at least five standard operations', 'Analyse'],
      ['Solve problems with graph traversal', 'Model a given scenario as a graph and justify the traversal used', 'Apply'],
      ['Design a data structure solution for a real problem', 'Submit a mini project with a written justification of the choices', 'Create'],
    ],
    [
      unit('dsa-u1', 'Unit 1: Linear structures', 10, [['Arrays', ['Memory layout', 'Insertion and deletion']], ['Linked lists', ['Singly and doubly linked', 'Circular lists']], ['Stacks and queues']]),
      unit('dsa-u2', 'Unit 2: Trees', 14, [['Binary search trees', ['Search, insert, delete']], ['AVL rotations', ['Single rotations', 'Double rotations']], ['Heaps', ['Priority queues']]]),
      unit('dsa-u3', 'Unit 3: Graphs', 12, [['Representations'], ['Traversal', ['Breadth-first', 'Depth-first']]]),
    ])
  d.units[0].clos = ['dsa-c1']
  d.units[1].clos = ['dsa-c1', 'dsa-c2']
  d.units[2].clos = ['dsa-c3']
  d.units[0].topics[0].clos = ['dsa-c2']
  d.units[2].topics[1].subClos = { 'Breadth-first': ['dsa-c3'], 'Depth-first': ['dsa-c3'] }
  d.assessments = [['Internal tests', 'Internal test', 25, 'Weeks 6 and 12', [1, 2]], ['Assignments', 'Assignment', 10, 'Through the semester', [1]], ['Online quizzes', 'Quiz', 5, 'Every third week', [2]], ['End-semester exam', 'End-semester exam', 60, 'End of semester', [1, 2, 3]]]
    .map(([name, type, weight, when, clos], i) => ({ id: `dsa-a${i}`, name, type, weight, when, clos: clos.map((n) => `dsa-c${n}`) }))
  /* CLO4 is deliberately left untaught and unassessed, so the gap report has something to show */
  d.map = matrix('dsa', ['eng', 'cse'], [
    [['po1', 3], ['po2', 2], ['po5', 2], ['pso1', 3]],
    [['po1', 3], ['po2', 3], ['po4', 1], ['pso1', 2]],
    [['po2', 3], ['po3', 2], ['pso1', 2]],
    [['po3', 3], ['po9', 1], ['po12', 1], ['pso3', 2]],
  ])
  d.files = [
    paper('dsa-syl', 'CS501 Data Structures syllabus.pdf', 'Official syllabus', 'CS501 Data Structures\nShibhi College, Department of Computer Science\nAcademic year 2026-27, Semester 5\n\nUnit 1: Linear structures (10 hours)\nUnit 2: Trees (14 hours)\nUnit 3: Graphs (12 hours)\n\nAssessment: internal tests 25, assignments 10, quizzes 5, end semester 60.'),
    paper('dsa-map', 'CS501 CLO PO mapping matrix.xlsx', 'Outcome mapping matrix', 'CLO|PO1|PO2|PO3|PO5|PSO1\nCLO1|3|2|0|2|3\nCLO2|3|3|0|0|2\nCLO3|0|3|2|0|2\nCLO4|0|0|3|0|0'),
    paper('dsa-plan', 'CS501 teaching plan.docx', 'Teaching plan', 'CS501 teaching plan\nWeeks 1 to 4: arrays, linked lists, stacks and queues\nWeeks 5 to 9: binary search trees, AVL trees and heaps\nWeeks 10 to 14: graph representations and traversal'),
  ]
  return d
}

const others = {
  'dbms-b': () => make('dbms', ['Design relational databases'], [['Write SQL queries', 'Answer ten query tasks on a sample database', 'Apply'], ['Normalise a schema up to BCNF', '', 'Analyse']], [unit('db-u1', 'Unit 1: Relational model', 10, [['Keys and constraints'], ['Relational algebra']]), unit('db-u2', 'Unit 2: SQL and normal forms', 14, [['Joins and nested queries'], ['Normalisation', ['1NF to BCNF']]])]),
  'os-b': () => make('os', ['Understand how an operating system manages resources'], [['Compare scheduling algorithms', 'Compute waiting and turnaround times for four algorithms', 'Analyse'], ['Explain how deadlocks are avoided', 'Trace the banker’s algorithm on a given state', 'Understand']], [unit('os-u1', 'Unit 1: Processes', 12, [['Process states'], ['CPU scheduling', ['FCFS', 'Round robin']]]), unit('os-u2', 'Unit 2: Concurrency', 12, [['Synchronisation', ['Semaphores']], ['Deadlocks']])]),
  'cn-a': () => make('cn', ['Understand layered network architecture'], [['Plan IP addressing and subnets', 'Produce a subnet plan for a given campus network', 'Apply'], ['Explain routing and transport protocols', 'Trace packets through a routed topology', 'Understand']], [unit('cn-u1', 'Unit 1: Foundations', 10, [['OSI and TCP/IP models'], ['Data link layer']]), unit('cn-u2', 'Unit 2: Network and transport', 14, [['IP addressing', ['Subnetting']], ['TCP and UDP']])]),
}

/* each CLO taught in the matching unit and supporting a couple of outcomes */
function linked(doc, key, programme) {
  const [eng, own] = programme === 'B.Sc Computer Science' ? ['sci', 'bsc'] : ['eng', programme === 'B.Tech IT' ? 'it' : 'cse']
  doc.clos.forEach((c, i) => { doc.units[i % doc.units.length].clos = [c.id]; doc.map[c.id] = { [`${eng}-po1`]: 3 - (i % 2), [`${eng}-po2`]: 2, [`${own}-pso${(i % 2) + 1}`]: 2 + (i % 2) } })
  doc.assessments.forEach((a, i) => { a.clos = i === 1 ? [doc.clos[0].id] : doc.clos.map((c) => c.id) })
  doc.files = [paper(`${key}-syl`, `${key.toUpperCase()} syllabus.pdf`, 'Official syllabus', `Sample syllabus\n\n${doc.units.map((u) => u.title).join('\n')}`)]
  return doc
}

/* a real Blob for a sample document */
export function sampleBlob(f, pdf) {
  const lines = f.sample.split('\n')
  if (f.name.endsWith('.xlsx')) return xlsx(lines.map((l) => l.split('|')))
  if (f.name.endsWith('.docx')) return docx(lines.map((text, i) => (i ? { text } : { title: text })))
  return pdf
}

/* adds outcome mapping to the sample curricula a teacher already has saved, leaving anything they changed alone */
export function addOutcomeMapping(data) {
  for (const cls of data.classes) {
    const c = cls.curriculum
    if (!c) continue
    c.draft = normalise(c.draft)
    c.versions = c.versions.map((v) => {
      const next = normalise(v)
      const seeded = v.note === 'First version for this semester' && /^2026-11-0[23]T09:00:00/.test(v.publishedAt)
      if (!seeded || v.outcomes === undefined) return next
      const fill = cls.id === 'dsa-a' ? dsa() : others[cls.id] && linked(others[cls.id](), cls.id.split('-')[0], cls.programme)
      if (!fill) return next
      return { ...next, ...fill, version: v.version, publishedAt: v.publishedAt, note: v.note, academicYear: v.academicYear }
    })
    c.versions.forEach((v) => { v.targets ??= targetsOf(v, cls.programme) })
  }
}

export function addCurricula(data) {
  const byId = Object.fromEntries(data.classes.map((c) => [c.id, c]))
  const publish = (cls, doc, when, note) => { publishDoc(cls, doc, note); cls.curriculum.versions.at(-1).publishedAt = when }

  if (byId['dsa-a'] && !byId['dsa-a'].curriculum) {
    const cls = byId['dsa-a']
    publish(cls, dsa(), '2026-11-02T09:00:00.000Z', 'First version for this semester')
    cls.unitLinks = { c1: 'dsa-u1', c2: 'dsa-u2', c3: 'dsa-u2', c4: 'dsa-u2', a1: 'dsa-u2', e1: 'dsa-u2' }
  }
  for (const [id, doc] of Object.entries(others)) {
    const cls = byId[id]
    if (!cls || cls.curriculum) continue
    const filled = linked(doc(), id.split('-')[0], cls.programme)
    if (id === 'dbms-b') cls.curriculum = { draft: filled, versions: [] }
    else publish(cls, filled, '2026-11-03T09:00:00.000Z', 'First version for this semester')
  }
  if (byId['os-b']) Object.assign(byId['os-b'], { selfEnrol: true, approval: false })
  if (byId['cn-a']) {
    Object.assign(byId['cn-a'], {
      selfEnrol: true, approval: true, prerequisites: ['Data Structures (CS501)'],
      requests: [['Kavya Suresh', '2024311'], ['Mohammed Faiz', '2024312']].map(([name, register], i) => ({ id: `req${i}`, name, register, email: `${name.toLowerCase().replace(' ', '.')}@shibhicollege.edu`, at: '2026-12-28T10:00:00.000Z', status: 'pending' })),
    })
  }

  if (byId['dsa-a'] && !byId['dsa-2025']) {
    const past = {
      ...structuredClone(byId['dsa-a']), id: 'dsa-2025', institutionId: tenant.id, facultyId: faculty.id, academicYear: '2025-26', status: 'archived', statusBefore: 'published', joinCode: 'OLD25A', selfEnrol: false, approval: false,
      students: structuredClone(byId['dsa-a'].students.slice(1, 4)), modules: [], progress: {}, sessions: [], assignments: [], exams: [], posts: [], reviews: [], moderation: {}, log: [], unitLinks: {}, curriculum: undefined,
    }
    const old = dsa()
    old.units = old.units.slice(0, 2)
    old.plan = old.plan.filter((p) => p.unitId !== 'dsa-u3')
    old.clos = old.clos.slice(0, 2)
    old.files = []
    publish(past, old, '2025-07-14T09:00:00.000Z', 'Syllabus for 2025-26')
    data.classes.push(past)
  }
}
