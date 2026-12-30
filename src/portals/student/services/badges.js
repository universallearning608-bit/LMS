/* How many things in each section of the side menu are new to this student. Notices and messages use
   their own unread marks; the rest are remembered per class once the student has visited the page. */
import { useEffect } from 'react'
import { isComing, liveSessions } from '../../../live/model'
import { closedFor } from '../../../assignments/model'
import { diary, studentEntry } from '../../../teaching/model'
import { nowLocal, today } from '../../teacher/lib/grades'
import { shift } from '../../teacher/components/sessionForm'
import { standing } from '../components/Assessments'
import { useMyAnnouncements } from '../components/myAnnouncements'
import { useMyMessages } from '../components/myMessages'
import { useMyResults } from '../components/myResults'
import { markSeen, useMyClasses } from './learning'

const released = (x) => x.published && !(x.publishAt > nowLocal())

/* { '/assignments': [{ cls, sid, id }], ... } */
export function useFresh() {
  const classes = useMyClasses().filter((c) => c.cls.status === 'published')
  const results = useMyResults()
  const each = (find) => classes.flatMap(({ cls, sid }) => {
    const seen = new Set(cls.seen?.[sid])
    return find(cls, sid).filter((id) => !seen.has(id)).map((id) => ({ cls, sid, id }))
  })
  return {
    '/assignments': each((c, sid) => c.assignments.filter((a) => released(a) && !a.work[sid] && !closedFor(a, sid)).map((a) => a.id)),
    '/exams': each((c, sid) => c.exams.filter((e) => released(e) && !e.work[sid] && standing(e, e.work[sid], sid).group < 2).map((e) => e.id)),
    '/diary': each((c) => diary(c).filter((e) => e.published && studentEntry(c, e).date >= shift(today(), -7)).map((e) => `diary-${e.id}`)),
    '/live-classes': each((c) => liveSessions([c]).filter((s) => isComing(s) && s.status !== 'cancelled' && s.date <= shift(today(), 7)).map((s) => `live-${s.id}`)),
    '/results': each((c) => (results.find((r) => r.c.id === c.id)?.items ?? []).filter((i) => i.mark != null).map((i) => `mark-${i.id}`)),
  }
}

/* the number beside each menu item; opening one of the pages above clears its number */
export function useBadges(path) {
  const fresh = useFresh()
  const classes = useMyClasses()
  const notices = useMyAnnouncements().unread.length
  const messages = useMyMessages().unread

  const here = fresh[path] ?? []
  const unseen = here.map((x) => x.id).join()
  useEffect(() => {
    if (!unseen) return
    for (const cls of new Set(here.map((x) => x.cls))) {
      const rows = here.filter((x) => x.cls === cls)
      markSeen(cls, rows[0].sid, rows.map((x) => x.id))
    }
  }, [unseen]) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    ...Object.fromEntries(Object.entries(fresh).map(([to, rows]) => [to, rows.length])),
    '/courses': classes.reduce((n, c) => n + c.fresh.materials.length + c.fresh.work.length + c.fresh.curriculum.length, 0),
    '/announcements': notices,
    '/messages': messages,
  }
}
