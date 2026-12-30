/* Announcements for the classes this student is enrolled in, and nothing else. */
import { isLive, order } from '../../../announcements/model'
import { update, useData } from '../../teacher/services/teacherApi'
import { student } from '../data'

export function useMyAnnouncements() {
  const { classes } = useData()
  const register = student.register.toLowerCase()
  const mine = classes.filter((c) => c.status === 'published').flatMap((c) => {
    const me = c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    return me ? [{ c, sid: me.id }] : []
  })
  const list = mine.flatMap(({ c, sid }) => c.posts.filter((p) => p.type === 'announcement' && isLive(p)).map((p) => ({ c, sid, p, read: Boolean(p.views?.[sid]) })))
    .sort((a, b) => order(a.p, b.p))
  return { list, unread: list.filter((r) => !r.read), classes: mine.map((m) => m.c) }
}

/* reading is also what the faculty view count is made of */
export function markRead(rows) {
  const unread = rows.filter((r) => !r.read)
  if (!unread.length) return
  update((s) => {
    for (const r of unread) {
      const post = s.classes.find((c) => c.id === r.c.id)?.posts.find((x) => x.id === r.p.id)
      if (post) (post.views ??= {})[r.sid] = new Date().toISOString()
    }
  })
}
