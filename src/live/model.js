/* A live class is a teaching session held online or in hybrid mode, so it also shows in the
   timetable and attendance. */
import { nowLocal } from '../portals/teacher/lib/grades'

export const isLive = (s) => s.delivery !== 'In-person'
export function liveState(s) {
  if (s.status === 'cancelled') return 'Cancelled'
  const now = nowLocal()
  if (`${s.date}T${s.end}` < now) return 'Ended'
  return `${s.date}T${s.start}` <= now ? 'Live now' : 'Upcoming'
}
export const liveSessions = (classes) => classes.flatMap((c) => c.sessions.filter(isLive).map((s) => ({ ...s, cls: c, state: liveState(s) })))
  .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
export const isComing = (s) => s.state === 'Upcoming' || s.state === 'Live now' || (s.state === 'Cancelled' && `${s.date}T${s.end}` >= nowLocal())
