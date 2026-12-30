/* Upcoming live classes of the classes the signed-in student is enrolled in. */
import { isComing, liveSessions } from '../../../live/model'
import { useData } from '../../teacher/services/teacherApi'
import { student } from '../data'

export function useMyLiveClasses() {
  const { classes } = useData()
  const register = student.register.toLowerCase()
  const mine = classes.filter((c) => c.status === 'published' && c.students.some((s) => s.status === 'active' && s.register.trim().toLowerCase() === register))
  return liveSessions(mine).filter((s) => isComing(s) && s.status !== 'cancelled')
}
