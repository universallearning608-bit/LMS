/* How an academic class is named. Every page uses these, so a class reads the same everywhere.
   A class is a group of students taking one subject. When and where it meets is a timetable session. */
export const years = ['First Year', 'Second Year', 'Third Year', 'Fourth Year', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
const roman = { 'First Year': 'I', 'Second Year': 'II', 'Third Year': 'III', 'Fourth Year': 'IV' }

/* "Data Structures – CSE III Year – Section A" */
export const classTitle = (c) => (c.name.toLowerCase().includes(c.subject.toLowerCase()) ? c.name : `${c.subject} – ${c.name}`)
/* "CSE III-A" */
export const group = (c) => `${c.programme.replace(/^\S+\s+/, '') || c.programme} ${roman[c.year] ?? c.year}-${c.section}`
export const classOption = (c) => [c.id, classTitle(c)]

/* "Mon, Wed 09:00", or the next dated session when no weekly pattern is set */
export function scheduleText(c) {
  if (c.weekly?.length) return [...Map.groupBy(c.weekly, (s) => s.start)].map(([start, slots]) => `${slots.map((s) => s.day).join(', ')} ${start}`).join('; ')
  const next = upcoming(c)
  return next ? `Next ${new Date(`${next.date}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ${next.start}` : ''
}
export const roomOf = (c) => c.classroom || c.weekly?.find((s) => s.room)?.room || upcoming(c)?.room || ''
function upcoming(c) {
  const today = new Date().toLocaleDateString('en-CA')
  return c.sessions.filter((s) => s.status !== 'cancelled' && s.date >= today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]
}
