/* The signed-in student's marks, worked out by the same functions as the teacher's gradebook.
   Only released marks are returned. */
import { breakdown, finalMark, gradeItems, gradeLetter, moderationFor } from '../../teacher/lib/grades'
import { useData } from '../../teacher/services/teacherApi'
import { student } from '../data'

export function useMyResults() {
  const { classes } = useData()
  const register = student.register.toLowerCase()
  return classes.filter((c) => c.status === 'published').flatMap((c) => {
    const me = c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    if (!me) return []
    const items = gradeItems(c).map((item) => {
      const released = item.released(me.id)
      const mark = released ? finalMark(c, item, me.id) : null
      const source = item.kind === 'exam' ? c.exams.find((e) => e.id === item.id) : c.assignments.find((a) => a.id === item.id)
      return { ...item, source, work: source.work[me.id], mark, late: released ? item.penalty(me.id) : 0, moderated: released ? moderationFor(c, item.id, me.id) : 0, request: c.reviews.filter((r) => r.sid === me.id && r.item === item.id).at(-1) }
    })
    const { parts, total } = breakdown(c, me.id, true)
    const overall = c.rules.released ? { total, grade: gradeLetter(total, c) } : null
    const marked = items.filter((i) => i.mark != null)
    return [{ c, sid: me.id, items, parts, overall, got: marked.reduce((n, i) => n + i.mark, 0), outOf: marked.reduce((n, i) => n + i.max, 0) }]
  })
}
