export const finalOf = ({ c, a, sid }) => { const item = gradeItems(c).find((i) => i.id === a.id); return item ? finalMark(c, item, sid) : null }

/* What faculty have published for the signed-in student, with where each one stands. */
import { blocked, dueFor, groupOf, statusOf } from '../../../assignments/model'
import { finalMark, gradeItems, nowLocal } from '../../teacher/lib/grades'
import { useData } from '../../teacher/services/teacherApi'
import { student } from '../data'

export function useMyAssignments() {
  const { classes } = useData()
  const register = student.register.toLowerCase()
  return classes.filter((c) => c.status === 'published').flatMap((c) => {
    const me = c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    if (!me) return []
    return c.assignments.filter((a) => a.published && !(a.publishAt > nowLocal())).map((a) => {
      const w = a.work[me.id]
      const status = statusOf(a, w, me.id)
      const reason = blocked(a, w, me.id)
      return { key: `${c.id}:${a.id}`, due: dueFor(a, me.id), c, a, sid: me.id, w, draft: a.drafts[groupOf(c, a, me.id)[0]], status, reason, todo: status === 'Pending' && !reason }
    })
  }).sort((x, y) => x.due.localeCompare(y.due))
}
