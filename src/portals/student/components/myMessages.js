/* The student's own conversations: one with each of their teachers. */
import { conversation } from '../../../messaging/model'
import { useData } from '../../teacher/services/teacherApi'
import { faculty } from '../../teacher/services/tenant'
import { student } from '../data'

export function useMyMessages() {
  const { classes, threads } = useData()
  const register = student.register.toLowerCase()
  const mine = classes.filter((c) => c.status === 'published').flatMap((c) => {
    const me = c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    return me ? [{ c, sid: me.id }] : []
  })
  const teacher = (key, name, about, ids) => {
    const messages = conversation(threads, ids).map((m) => ({ ...m, mine: m.from !== 'me', unread: m.from === 'me' && !m.seen, seen: m.read }))
    return { key, name, about, ids, messages, last: messages.at(-1), unread: messages.filter((m) => m.unread).length }
  }
  const list = [
    ...(mine.length ? [teacher('iyer', faculty.name, mine.map((m) => m.c.subject).join(', '), mine.map((m) => m.sid))] : []),
    teacher('nair', 'Prof. R. Nair', 'Database Systems', [`nair:${student.register}`]),
  ]
  return { list, unread: list.reduce((n, t) => n + t.unread, 0) }
}
