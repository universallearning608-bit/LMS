/* Quizzes and examinations, shared by the faculty and student portals. They live in cls.exams.
   work[studentId] = { answers, manual, feedback, marks, at, tries: [...], counted, live }
   The top-level answers and manual always belong to the attempt that counts, which is what the gradebook reads. */
import { autoMarked, correct, uid } from '../content/model'

export { autoMarked, correct, uid }
export const TYPE_NAMES = { mcq: 'Multiple choice', tf: 'True or false', blank: 'Fill in the blank', short: 'Short answer', long: 'Long answer', written: 'Descriptive' }
export const KINDS = {
  Quiz: { label: 'Quiz', blurb: 'A quick multiple-choice check, marked automatically', types: ['mcq'] },
  Exam: { label: 'Formal examination', blurb: 'Objective and written questions, with your evaluation', types: ['mcq', 'tf', 'blank', 'short', 'long'] },
}

const pad = (n) => String(n).padStart(2, '0')
export const stamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`

export const newQuestion = (type = 'mcq') => ({
  id: uid(), type, text: '', details: '', image: '', explanation: '', marks: type === 'long' ? 10 : type === 'short' ? 4 : 2,
  options: type === 'mcq' ? ['', '', '', ''] : type === 'tf' ? ['True', 'False'] : [], answer: type === 'mcq' || type === 'tf' ? 0 : '',
})

export function newAssessment(kind) {
  const start = new Date(Date.now() + 86400000); start.setHours(10, 0, 0, 0)
  const end = new Date(start); end.setHours(18, 0)
  return {
    kind, title: '', instructions: '', total: kind === 'Quiz' ? 10 : 50, duration: kind === 'Quiz' ? 15 : 90, attempts: 1,
    start: stamp(start), end: stamp(end), shuffle: kind === 'Quiz', shuffleOptions: kind === 'Quiz', instant: kind === 'Quiz',
    published: false, publishAt: '', results: false, questions: [newQuestion()],
  }
}

export const marksOf = (list) => list.reduce((n, q) => n + Number(q.marks || 0), 0)

export function questionProblem(q) {
  if (!q.text.trim()) return 'has no question text.'
  if (!(q.marks > 0)) return 'needs marks above 0.'
  if ((q.type === 'mcq' || q.type === 'tf') && q.options.some((o) => !o.trim())) return 'has an empty option.'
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
    const sum = marksOf(e.questions)
    return sum === Number(e.total) ? '' : `Questions add up to ${sum} marks, but the total is ${e.total}.`
  }
  if (step === 2) {
    if (!e.start || !e.end) return 'Choose the start and end.'
    if (e.end <= e.start) return 'The end must be after the start.'
    if (!(e.duration >= 1 && e.duration <= 300)) return 'Duration must be 1 to 300 minutes.'
    if (!(e.attempts >= 1 && e.attempts <= 5)) return 'Attempts must be 1 to 5.'
  }
  return ''
}
export const firstProblem = (e) => [0, 1, 2].map((s) => stepProblem(e, s)).find(Boolean) ?? ''

export const triesOf = (w) => w?.tries ?? (w?.answers ? [{ answers: w.answers, manual: w.manual, at: w.at }] : [])
export const tried = (w) => Boolean(w && (w.answers || w.marks != null))
export const autoOf = (questions, answers) => questions.reduce((n, q) => n + (autoMarked(q) && correct(q, answers[q.id]) ? Number(q.marks) : 0), 0)

/* moves the attempt in progress into the list of submitted ones */
export function submitLive(exam, sid, at = new Date()) {
  const w = exam.work[sid]
  if (!w?.live) return
  const tries = [...triesOf(w), { answers: w.live.answers, manual: {}, feedback: {}, started: w.live.started, at: at.toISOString() }]
  /* a quiz counts the best attempt; an examination counts the latest */
  const scores = tries.map((t) => autoOf(exam.questions, t.answers))
  const counted = exam.kind === 'Quiz' ? scores.lastIndexOf(Math.max(...scores)) : tries.length - 1
  const c = tries[counted]
  exam.work[sid] = { tries, counted, answers: c.answers, manual: c.manual ?? {}, feedback: c.feedback ?? {}, at: c.at }
}
export const overdue = (exam) => Object.entries(exam.work).filter(([, w]) => w.live && w.live.ends <= Date.now()).map(([sid]) => sid)
/* hands in anything whose time ran out while nobody was looking */
export function settle(cls) {
  for (const e of cls.exams) for (const sid of overdue(e)) submitLive(e, sid, new Date(e.work[sid].live.ends))
}

const shuffled = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v)
/* the order one attempt is shown in */
export function newRun(exam, now = Date.now()) {
  const list = exam.shuffle ? shuffled(exam.questions) : exam.questions
  return {
    started: new Date(now).toISOString(), ends: now + exam.duration * 60000, answers: {}, review: {}, at: 0,
    order: list.map((q) => q.id),
    options: Object.fromEntries(list.map((q) => { const i = q.options.map((_, n) => n); return [q.id, exam.shuffleOptions && q.type === 'mcq' ? shuffled(i) : i] })),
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
