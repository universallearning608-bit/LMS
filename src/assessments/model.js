/* Quizzes and examinations, shared by the faculty and student portals. They live in cls.exams.
   work[studentId] = { answers, manual, feedback, marks, at, tries: [...], counted, live }
   The top-level answers and manual always belong to the attempt that counts, which is what the gradebook reads.
   Also: events[studentId] is the activity log, extra and until give one student more attempts or time,
   and pools = [{id, name, draw}] are sets of questions (q.pool) from which each attempt draws a few.
   Access codes, resume limits and logs are prototype controls: they are checked in this browser only. */
import { autoMarked, correct, uid } from '../content/model'

export { autoMarked, correct, uid }
export const TYPE_NAMES = { mcq: 'Multiple choice', multi: 'Multiple select', tf: 'True or false', short: 'Short answer', long: 'Long answer', blank: 'Fill in the blank', matching: 'Matching', numerical: 'Numerical', image: 'Image based', code: 'Coding', written: 'Descriptive' }
export const KINDS = {
  Quiz: { label: 'Quiz', blurb: 'A quick multiple-choice check, marked automatically', types: ['mcq'] },
  Exam: { label: 'Formal examination', blurb: 'Objective and written questions, with your evaluation', types: ['mcq', 'multi', 'tf', 'blank', 'numerical', 'matching', 'short', 'long', 'code'] },
}

const pad = (n) => String(n).padStart(2, '0')
export const stamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`

/* one choice is marked: mcq, tf and picture questions. 'image' exists only in the question repository */
export const singleChoice = (q) => q.type === 'mcq' || q.type === 'tf' || q.type === 'image'

export const newQuestion = (type = 'mcq') => ({
  id: uid(), type, text: '', details: '', image: '', explanation: '', marks: type === 'long' || type === 'code' ? 10 : type === 'short' ? 4 : 2,
  options: type === 'mcq' || type === 'multi' || type === 'image' ? ['', '', '', ''] : type === 'tf' ? ['True', 'False'] : [],
  answer: type === 'mcq' || type === 'tf' || type === 'image' ? 0 : type === 'multi' ? [] : type === 'matching' ? null : '',
  ...(type === 'matching' ? { pairs: [{ left: '', right: '' }, { left: '', right: '' }] } : {}),
  ...(type === 'numerical' ? { tolerance: 0 } : {}),
  ...(type === 'code' ? { language: 'Python', starter: '' } : {}),
})

/* the right-hand side of a matching question, in an order that does not give the answer away */
export const matchChoices = (q) => q.pairs.map((p) => p.right).sort((a, b) => a.localeCompare(b))

/* a student's answer, or the answer key, as readable text */
export function answerText(q, value) {
  if (value == null || value === '') return ''
  if (q.type === 'multi') return [...value].sort().map((i) => q.options[i]).join(', ')
  if (q.type === 'matching') return q.pairs.map((p, i) => `${p.left}: ${value[i] || 'not matched'}`).join('\n')
  return q.options.length ? q.options[value] ?? '' : String(value)
}
export function keyText(q) {
  if (q.type === 'matching') return q.pairs.map((p) => `${p.left}: ${p.right}`).join('\n')
  if (q.type === 'blank') return String(q.answer).split('|').join(' or ')
  if (q.type === 'numerical') return Number(q.tolerance) ? `${q.answer} (within ${q.tolerance})` : String(q.answer)
  return answerText(q, q.answer)
}

export function newAssessment(kind) {
  const start = new Date(Date.now() + 86400000); start.setHours(10, 0, 0, 0)
  const end = new Date(start); end.setHours(18, 0)
  return {
    kind, title: '', instructions: '', total: kind === 'Quiz' ? 10 : 50, duration: kind === 'Quiz' ? 15 : 90, attempts: 1,
    start: stamp(start), end: stamp(end), shuffle: kind === 'Quiz', shuffleOptions: kind === 'Quiz', instant: kind === 'Quiz',
    published: false, publishAt: '', results: false, questions: [newQuestion()],
    allowResume: true, maxResumes: 3, noBack: false, code: '', pools: [], events: {}, extra: {}, until: {},
  }
}

export const poolsOf = (e) => (e.pools ?? []).filter((p) => e.questions.some((q) => q.pool === p.id))
/* the marks and number of questions one student is set */
export function maxOf(e) {
  const fixed = e.questions.filter((q) => !q.pool).reduce((n, q) => n + Number(q.marks || 0), 0)
  return fixed + poolsOf(e).reduce((n, p) => n + p.draw * Number(e.questions.find((q) => q.pool === p.id).marks || 0), 0)
}
export const countOf = (e) => e.questions.filter((q) => !q.pool).length + poolsOf(e).reduce((n, p) => n + p.draw, 0)
/* the questions one attempt was actually given */
export const paperOf = (e, attempt) => (attempt?.order ? e.questions.filter((q) => attempt.order.includes(q.id)) : e.questions.filter((q) => !q.pool))

export const attemptsFor = (e, sid) => e.attempts + (e.extra?.[sid] ?? 0)
export const endFor = (e, sid) => (e.until?.[sid] > e.end ? e.until[sid] : e.end)
/* 0 as the maximum means no limit; a teacher can grant further resumes to one student */
export const resumesLeft = (e, live) => (e.allowResume === false ? 0 : e.maxResumes || Infinity) + (live.granted ?? 0) - (live.resumes ?? 0)

/* Saves only what one tab changed onto the latest stored attempt, so a second tab cannot wipe newer answers.
   `rev` counts saves and `by` names the tab that made the last one. A null answer means it was cleared. */
export function applyPatch(live, patch, tab, noBack = false) {
  for (const [id, v] of Object.entries(patch.answers ?? {})) { if (v == null) delete live.answers[id]; else live.answers[id] = v }
  for (const [id, v] of Object.entries(patch.review ?? {})) live.review[id] = v
  if (patch.at != null) live.at = noBack ? Math.max(live.at, patch.at) : patch.at
  live.rev = (live.rev ?? 0) + 1
  live.by = tab
}

export const codeFor = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('')

/* adds to a student's activity log; a repeat of the last line only moves its time */
export function logEvent(exam, sid, type, detail = '', at = new Date()) {
  exam.events ??= {}
  const list = (exam.events[sid] ??= [])
  const last = list.at(-1)
  if (last && last.type === type && last.detail === detail && at - new Date(last.at) < 60000) last.at = at.toISOString()
  else list.push({ at: at.toISOString(), type, detail })
  if (list.length > 200) list.splice(0, list.length - 200)
}
export const EVENT_NAMES = {
  started: 'Started', resumed: 'Resumed', saved: 'Answer saved', moved: 'Moved to a question', hidden: 'Left the tab', visible: 'Returned to the tab', left: 'Left the examination',
  submitted: 'Submitted', auto: 'Submitted automatically', code: 'Wrong access code', blocked: 'Resume refused', granted: 'Resume allowed by teacher', extra: 'Extra attempt given',
}

export const marksOf = (list) => list.reduce((n, q) => n + Number(q.marks || 0), 0)

export function questionProblem(q) {
  if (!q.text.trim()) return 'has no question text.'
  if (!(q.marks > 0)) return 'needs marks above 0.'
  if ((singleChoice(q) || q.type === 'multi') && q.options.some((o) => !o.trim())) return 'has an empty option.'
  if (q.type === 'image' && !q.image) return 'needs a picture.'
  if (q.type === 'multi' && !q.answer.length) return 'needs at least one correct option.'
  if (q.type === 'numerical' && (String(q.answer).trim() === '' || Number.isNaN(Number(q.answer)))) return 'needs a number as the correct answer.'
  if (q.type === 'numerical' && !(Number(q.tolerance || 0) >= 0)) return 'needs a tolerance of 0 or more.'
  if (q.type === 'matching' && (q.pairs.length < 2 || q.pairs.some((p) => !p.left.trim() || !p.right.trim()))) return 'needs at least two complete pairs.'
  if (q.type === 'blank' && !String(q.answer).trim()) return 'needs an accepted answer.'
  return ''
}

/* what stops each builder step from being complete, or '' */
export function stepProblem(e, step) {
  if (step === 0) {
    if (!e.title.trim()) return 'Add a title.'
    return e.total > 0 ? '' : 'Total marks must be above 0.'
  }
  if (step === 1) {
    if (!e.questions.length) return 'Add at least one question.'
    for (const [i, q] of e.questions.entries()) { const p = questionProblem(q); if (p) return `Question ${i + 1} ${p}` }
    for (const p of poolsOf(e)) {
      const inPool = e.questions.filter((q) => q.pool === p.id)
      if (!(p.draw >= 1 && p.draw <= inPool.length)) return `Pool “${p.name}”: draw from 1 to ${inPool.length} questions.`
      if (inPool.some((q) => Number(q.marks) !== Number(inPool[0].marks))) return `Pool “${p.name}”: every question needs the same marks.`
    }
    for (const [i, q] of e.questions.entries()) {
      if (q.rubric?.length && q.rubric.reduce((n, r) => n + Number(r.max || 0), 0) !== Number(q.marks)) return `Question ${i + 1}: the rubric must add up to ${q.marks} marks.`
    }
    const sum = maxOf(e)
    return sum === Number(e.total) ? '' : `Questions add up to ${sum} marks, but the total is ${e.total}.`
  }
  if (step === 2) {
    if (!e.start || !e.end) return 'Choose the start and end.'
    if (e.end <= e.start) return 'The end must be after the start.'
    if (!(e.duration >= 1 && e.duration <= 300)) return 'Duration must be 1 to 300 minutes.'
    if (!(e.attempts >= 1 && e.attempts <= 5)) return 'Attempts must be 1 to 5.'
    if (e.allowResume !== false && !((e.maxResumes ?? 0) >= 0 && (e.maxResumes ?? 0) <= 20)) return 'Resumes must be from 0 (no limit) to 20.'
  }
  return ''
}
export const firstProblem = (e) => [0, 1, 2].map((s) => stepProblem(e, s)).find(Boolean) ?? ''

export const triesOf = (w) => w?.tries ?? (w?.answers ? [{ answers: w.answers, manual: w.manual, at: w.at }] : [])
export const tried = (w) => Boolean(w && (w.answers || w.marks != null))
export const autoOf = (questions, answers) => questions.reduce((n, q) => n + (autoMarked(q) && correct(q, answers[q.id]) ? Number(q.marks) : 0), 0)

/* moves the attempt in progress into the list of submitted ones */
export function submitLive(exam, sid, at = new Date(), auto = false) {
  const w = exam.work[sid]
  if (!w?.live) return
  const tries = [...triesOf(w), { answers: w.live.answers, order: w.live.order, manual: {}, feedback: {}, started: w.live.started, at: at.toISOString() }]
  /* a quiz counts the best attempt; an examination counts the latest */
  const scores = tries.map((t) => autoOf(exam.questions, t.answers))
  const counted = exam.kind === 'Quiz' ? scores.lastIndexOf(Math.max(...scores)) : tries.length - 1
  const c = tries[counted]
  exam.work[sid] = { tries, counted, answers: c.answers, order: c.order, manual: c.manual ?? {}, feedback: c.feedback ?? {}, rubric: c.rubric ?? {}, comment: c.comment ?? '', at: c.at }
  logEvent(exam, sid, auto ? 'auto' : 'submitted', `Attempt ${tries.length}`, at)
}
export const overdue = (exam) => Object.entries(exam.work).filter(([, w]) => w.live && w.live.ends <= Date.now()).map(([sid]) => sid)
/* hands in anything whose time ran out while nobody was looking */
export function settle(cls) {
  for (const e of cls.exams) for (const sid of overdue(e)) submitLive(e, sid, new Date(e.work[sid].live.ends), true)
}

const shuffled = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v)
/* the order one attempt is shown in */
export function newRun(exam, now = Date.now()) {
  const drawn = new Set(poolsOf(exam).flatMap((p) => shuffled(exam.questions.filter((q) => q.pool === p.id)).slice(0, p.draw).map((q) => q.id)))
  const set = exam.questions.filter((q) => !q.pool || drawn.has(q.id))
  const list = exam.shuffle ? shuffled(set) : set
  return {
    rev: 0, resumes: 0,
    started: new Date(now).toISOString(), ends: now + exam.duration * 60000, answers: {}, review: {}, at: 0,
    order: list.map((q) => q.id),
    options: Object.fromEntries(list.map((q) => { const i = q.options.map((_, n) => n); return [q.id, exam.shuffleOptions && (q.type === 'mcq' || q.type === 'multi') ? shuffled(i) : i] })),
  }
}

/* keeps pictures small enough to store in the browser */
export function shrink(file, side = 900) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, side / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      const g = c.getContext('2d')
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('not an image')) }
    img.src = url
  })
}
