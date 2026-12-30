/* Everything here pretends to be a server: invitations, student submissions and quiz attempts. */
import { handIn, sampleFile } from '../../../assignments/model'
import { active, nowLocal } from '../lib/grades'
import { updateClass } from './teacherApi'
import { toast } from './notify'

export function sendInvites(classId, ids) {
  updateClass(classId, (c) => { for (const s of c.students) if (ids.includes(s.id)) s.invite = { ...s.invite, status: 'Pending', at: nowLocal() } })
  ids.forEach((id, i) => setTimeout(() => {
    updateClass(classId, (c) => {
      const s = c.students.find((x) => x.id === id)
      if (!s) return
      const tries = (s.invite.tries ?? 0) + 1
      /* one address in every five fails the first time, so the retry can be shown */
      s.invite = { status: tries === 1 && i % 5 === 2 ? 'Failed' : 'Sent', tries, at: nowLocal() }
    })
    if (i === ids.length - 1) toast(`Invitations processed for ${ids.length} student${ids.length > 1 ? 's' : ''} (simulated).`)
  }, 700 + i * 250))
}

export function simulateSubmissions(classId, assignmentId) {
  updateClass(classId, (c) => {
    const a = c.assignments.find((x) => x.id === assignmentId)
    active(c).forEach((s, i) => {
      if (a.work[s.id] || i % 6 === 5) return
      handIn(c, a, s.id, {
        text: a.mode === 'files' ? '' : 'Sample written response for this assignment.',
        files: a.mode === 'text' ? [] : [sampleFile(`${s.register}_work.pdf`, `${a.title}\nSubmitted by ${s.name}\n\nSample submitted work for the demo.`)],
      })
    })
  }, 'Sample submissions added')
}

export function simulateAttempts(classId, examId) {
  updateClass(classId, (c) => {
    const e = c.exams.find((x) => x.id === examId)
    active(c).forEach((s, i) => {
      if (e.work[s.id] || i % 7 === 6) return
      const answers = Object.fromEntries(e.questions.map((q, n) => {
        const wrong = (i + n) % 4 === 0
        if (q.type === 'mcq' || q.type === 'tf') return [q.id, wrong ? (q.answer + 1) % q.options.length : q.answer]
        if (q.type === 'blank') return [q.id, wrong ? 'not sure' : String(q.answer).split('|')[0]]
        if (q.type === 'multi') return [q.id, wrong ? q.options.map((_, k) => k).filter((k) => !q.answer.includes(k)).slice(0, 1) : q.answer]
        if (q.type === 'numerical') return [q.id, String(Number(q.answer) + (wrong ? 1 + Number(q.tolerance || 0) : 0))]
        if (q.type === 'matching') return [q.id, q.pairs.map((p, k) => (wrong ? q.pairs[(k + 1) % q.pairs.length].right : p.right))]
        return [q.id, 'Sample written answer for this question.']
      }))
      e.work[s.id] = { answers, manual: {}, at: new Date().toISOString() }
    })
  }, 'Sample attempts added')
}
