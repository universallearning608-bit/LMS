/* Independent courses. They belong to an instructor, not to a class, and are kept apart from class data.
   course = { id, ownerId, institutionId, status, listed, content, live, version, versions, announcements }
   `content` is what the instructor is editing; `live` is the published copy students see. */
import { blankItem, correct, autoMarked, problem, uid } from '../content/model'

export { uid }
export const CATEGORIES = {
  'Computer Science': ['Programming', 'Data structures', 'Databases', 'Web development', 'Networks'],
  'Data and AI': ['Machine learning', 'Data analysis', 'Statistics'],
  Business: ['Management', 'Finance', 'Marketing'],
  Design: ['UI and UX', 'Graphic design'],
  Engineering: ['Electronics', 'Mechanical'],
  'Personal development': ['Communication', 'Career skills'],
}
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
export const LANGUAGES = ['English', 'Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Kannada']
export const LESSON_TYPES = {
  video: 'Video lesson', note: 'Notes and explanation', resource: 'Document or link', slides: 'Embedded presentation',
  audio: 'Audio', activity: 'Coding or activity', discussion: 'Discussion or reflection',
}
export const ASSESSMENT_TYPES = { quiz: 'Quiz', coding: 'Coding assignment', project: 'Practical or project' }
export const STATUS = { draft: ['Draft', 'plain'], review: ['Under review', 'warn'], published: ['Published', 'good'], archived: ['Archived', 'bad'] }
export const VISIBILITY = { public: 'Public in Self-paced courses', institution: 'My institution only', private: 'Private' }

export function blankLesson(type) {
  const extra = { duration: 10, preview: false, downloads: [] }
  if (type === 'slides') return { id: uid(), type, title: '', url: '', html: '', ...extra }
  if (type === 'audio') return { id: uid(), type, title: '', url: '', about: '', fileId: '', html: '', ...extra }
  return { html: '', ...blankItem(type), status: 'published', ...extra }
}

export function lessonProblem(l) {
  if (!l.title.trim()) return 'Add a title.'
  if (l.type === 'slides') return /^https:\/\/\S+\.\S+/i.test(l.url) ? '' : 'Paste the https:// embed link of the presentation.'
  if (l.type === 'audio') return l.fileId || l.sample || /^https?:\/\/\S+/i.test(l.url) ? '' : 'Upload audio or paste a link.'
  return problem(l)
}

export const newAssessment = (type, moduleId) => ({
  id: uid(), type, moduleId, title: '', instructions: '', pass: 50, attempts: 3, marks: 20,
  questions: [], starter: 'function solve(input) {\n  // write your code here\n}\n', tests: [{ id: uid(), call: '', expect: '' }],
})

export const blankContent = (instructor) => ({
  title: '', subtitle: '', description: '', objectives: [''], category: '', subcategory: '', level: 'Beginner', language: 'English',
  thumbnail: '', promo: { url: '', fileId: '', name: '', size: 0 }, prerequisites: '', audience: '', skills: [], instructor,
  modules: [], assessments: [],
  settings: { price: 'free', amount: '', visibility: 'public', enrolment: 'open', accessDays: 0, pace: 'self', start: '', end: '', certificate: true, completion: 100, needPass: true, requires: '', discussions: true, announcements: true },
})

export const lessonsOf = (content) => content.modules.flatMap((m) => m.items.map((l) => ({ m, l })))
export const minutesOf = (content) => lessonsOf(content).reduce((n, x) => n + Number(x.l.duration || 0), 0)
export const length = (min) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`)
/* module assessments follow their module; the final one (no module) comes last */
export const assessmentsFor = (content, moduleId) => content.assessments.filter((a) => (moduleId ? a.moduleId === moduleId : !content.modules.some((m) => m.id === a.moduleId)))
export const outline = (content) => [
  ...content.modules.flatMap((m) => [...m.items.map((l) => ({ key: l.id, m, l })), ...assessmentsFor(content, m.id).map((a) => ({ key: a.id, m, a }))]),
  ...assessmentsFor(content, '').map((a) => ({ key: a.id, a })),
]

export const totalMarks = (a) => (a.type === 'quiz' ? a.questions.reduce((n, q) => n + Number(q.marks || 0), 0) : Number(a.marks))
export const needsMarking = (a) => a.type === 'project' || (a.type === 'quiz' && a.questions.some((q) => !autoMarked(q)))
export const autoScore = (a, answers) => a.questions.reduce((n, q) => n + (autoMarked(q) && correct(q, answers[q.id]) ? Number(q.marks) : 0), 0)
export const percentOf = (a, t) => (totalMarks(a) ? Math.round((t.score / totalMarks(a)) * 100) : 0)
export const passed = (a, tries = []) => tries.some((t) => t.status === 'graded' && percentOf(a, t) >= a.pass)

export function progressOf(content, record) {
  const lessons = lessonsOf(content)
  const done = lessons.filter((x) => record?.progress[x.l.id]?.done).length
  const cleared = content.assessments.filter((a) => passed(a, record?.attempts[a.id])).length
  const all = lessons.length + content.assessments.length
  return { done, lessons: lessons.length, cleared, percent: all ? Math.round(((done + cleared) / all) * 100) : 0 }
}
export function isComplete(content, record) {
  const p = progressOf(content, record)
  const s = content.settings
  return p.lessons > 0 && (p.done / p.lessons) * 100 >= s.completion && (!s.needPass || p.cleared === content.assessments.length)
}

/* why an enrolled student cannot study yet, or '' */
export function accessProblem(content, record, today = new Date()) {
  if (record.status === 'pending') return 'Your request is waiting for the instructor to approve it.'
  if (record.status === 'rejected') return 'The instructor did not approve this request.'
  const s = content.settings
  const day = today.toLocaleDateString('en-CA')
  if (s.pace === 'scheduled' && s.start && day < s.start) return `This course opens on ${s.start}.`
  if (s.pace === 'scheduled' && s.end && day > s.end) return `This course closed on ${s.end}.`
  if (s.accessDays > 0 && today - new Date(record.at) > s.accessDays * 86400000) return `Your ${s.accessDays} days of access have ended.`
  return ''
}

export const canSee = (course, institutionId) => Boolean(course.listed && course.live)
  && (course.live.settings.visibility === 'public' || (course.live.settings.visibility === 'institution' && course.institutionId === institutionId))

/* what has to be filled in before a course can be published */
export function checklist(c) {
  const lessons = lessonsOf(c)
  const badLesson = lessons.find((x) => lessonProblem(x.l))
  const badTest = c.assessments.find((a) => assessmentProblem(a))
  const s = c.settings
  return [
    [0, 'Title and subtitle', Boolean(c.title.trim() && c.subtitle.trim())],
    [0, 'Description (at least 40 characters)', c.description.trim().length >= 40],
    [0, 'At least one learning objective', c.objectives.some((o) => o.trim())],
    [0, 'Category and subcategory', Boolean(c.category && c.subcategory)],
    [0, 'Instructor headline and credentials', Boolean(c.instructor.headline.trim() && c.instructor.credentials.trim())],
    [1, 'Every module has a title and a lesson', c.modules.length > 0 && c.modules.every((m) => m.title.trim() && m.items.length)],
    [1, badLesson ? `Finish lesson “${badLesson.l.title || 'Untitled'}”` : 'All lessons are complete', lessons.length > 0 && !badLesson],
    [2, badTest ? `Finish assessment “${badTest.title || 'Untitled'}”` : 'Assessments are complete', !badTest],
    [3, 'Price, schedule and certificate rules are valid', (s.price === 'free' || Number(s.amount) > 0) && (s.pace === 'self' || Boolean(s.start && s.end && s.end >= s.start)) && s.completion >= 1 && s.completion <= 100],
  ].map(([step, label, ok]) => ({ step, label, ok }))
}

export function assessmentProblem(a) {
  if (!a.title.trim()) return 'Add a title.'
  if (!(a.pass >= 1 && a.pass <= 100)) return 'Passing marks must be 1 to 100 percent.'
  if (!(a.attempts >= 0)) return 'Attempts cannot be negative.'
  if (a.type === 'quiz') {
    if (!a.questions.length) return 'Add at least one question.'
    const i = a.questions.findIndex((q) => !q.text.trim() || !(q.marks > 0) || (q.options.length && q.options.some((o) => !o.trim())) || (q.type === 'blank' && !String(q.answer).trim()))
    return i < 0 ? '' : `Question ${i + 1} is incomplete.`
  }
  if (!a.instructions.trim()) return 'Describe the task.'
  if (!(a.marks > 0)) return 'Marks must be above 0.'
  if (a.type === 'coding' && (!a.tests.length || a.tests.some((t) => !t.call.trim() || !t.expect.trim()))) return 'Complete every test case.'
  return ''
}
