/* Made-up lesson plans and diary entries, laid over the sample timetable and curriculum. */
import { shift, weekday } from '../portals/teacher/components/sessionForm'
import { today } from '../portals/teacher/lib/grades'
import { byTime, curriculumTopics, mondayOf } from './model'

/* for each recorded session: [topic number, how far it got]; then the sessions still to be written up and those ahead */
const hours = { 'dsa-a': '12:00', 'os-b': '16:00', 'cn-a': '11:00' }
const scripts = {
  'dsa-a': { taught: [[[0, 'done']], [[1, 'partial']], [[1, 'done']], [[2, 'done']], [[3, 'done']], [[4, 'partial']], [[4, 'partial'], [5, 'missed']], [[4, 'partial']], [[5, 'partial']]], unwritten: [5, 6], ahead: [6, 6, 7, 7] },
  'os-b': { taught: [[[0, 'done']], [[1, 'partial']], [[1, 'done']], [[2, 'partial']]], unwritten: [2], ahead: [3, 3] },
  'cn-a': { taught: [[[0, 'done']], [[1, 'done']], [[2, 'partial']]], unwritten: [2], ahead: [3] },
}
/* a few more sessions ahead, so there is a coming fortnight to plan; one of them has been moved */
function addUpcoming(data, cls, at) {
  const taken = data.classes.flatMap((c) => c.sessions)
  const room = cls.sessions.find((s) => s.room)?.room ?? ''
  let added = 0
  for (let n = 2; n <= 21 && added < 5; n += 1) {
    const date = shift(today(), n)
    if (weekday(date) === 'Sun' || data.holidays.some((h) => h.date === date) || taken.some((s) => s.date === date && s.start === at)) continue
    if (n % 3 === 1) continue
    const session = { id: `${cls.id}-up${added}`, date, start: at, end: `${String(Number(at.slice(0, 2)) + 1).padStart(2, '0')}:00`, room, type: 'Lecture', delivery: 'In-person', notes: '', title: '', link: '', recording: '', substitute: '', status: 'scheduled', marks: {} }
    if (added === 1) session.movedFrom = { date: shift(date, weekday(shift(date, -1)) === 'Sun' ? -2 : -1), start: at }
    cls.sessions.push(session)
    added++
  }
}

const reasons = { partial: 'The worked examples took longer than planned.', missed: 'Ran out of time after student questions.' }

export function addTeaching(data) {
  for (const cls of data.classes) {
    const script = scripts[cls.id]
    const topics = curriculumTopics(cls)
    if (!script || !topics.length || cls.lessons || cls.diary) continue
    addUpcoming(data, cls, hours[cls.id])
    const held = cls.sessions.filter((s) => s.status !== 'cancelled').sort(byTime)
    const past = held.filter((s) => s.date < today()).slice(-(script.taught.length + script.unwritten.length))
    const recorded = past.slice(0, past.length - script.unwritten.length)
    const pick = (n) => { const { id, unitId, title } = topics[n % topics.length]; return { id, unitId, title } }
    const plan = (s, list) => ({
      id: `${s.id}-plan`, sessionId: s.id, date: s.date, start: s.start, end: s.end, type: s.type, topics: list,
      objectives: `Students can explain and apply ${list.map((t) => t.title.toLowerCase()).join(' and ')}.`,
      methods: s.type === 'Practical' ? ['Practical', 'Problem solving'] : ['Lecture', 'Discussion'],
      outcomes: `Solve a short problem on ${list[0].title.toLowerCase()} without help.`,
      references: 'Course text, matching chapter. Class slides.', shared: true,
    })
    cls.lessons = []
    cls.diary = recorded.map((s, i) => {
      const list = script.taught[i % script.taught.length]
      const planned = list.map(([n]) => pick(n))
      cls.lessons.push(plan(s, planned))
      const worst = list.find(([, st]) => st === 'missed')?.[1] ?? list.find(([, st]) => st === 'partial')?.[1]
      return {
        id: `${s.id}-diary`, sessionId: s.id, date: s.date, start: s.start, end: s.end, type: s.type,
        topics: list.map(([n, status]) => ({ ...pick(n), status, planned: true })),
        reason: worst ? reasons[worst] : '',
        extra: cls.id === 'dsa-a' && i === 4 ? ['How search cost depends on tree height'] : [],
        homework: i % 2 ? '' : `Practice questions on ${planned[0].title.toLowerCase()}.`,
        activities: s.type === 'Practical' ? 'Pair programming exercise in the lab.' : 'Board problem solved in pairs.',
        summary: `We worked on ${planned.map((t) => t.title.toLowerCase()).join(' and ')} with examples.`,
        next: worst ? 'Finish the remaining part with one more example.' : 'Start with a five minute recap.',
        observations: i % 3 ? 'Most students followed; a few need more practice.' : 'Good questions from the back rows.',
        engagement: i % 4 === 2 ? 'Mixed' : 'Engaged', remarks: '', published: i < recorded.length - 1, savedAt: `${s.date}T${s.end}`,
      }
    })
    past.slice(recorded.length).forEach((s, i) => cls.lessons.push(plan(s, [pick(script.unwritten[i])])))
    held.filter((s) => s.date >= today()).slice(0, script.ahead.length).forEach((s, i) => cls.lessons.push(plan(s, [pick(script.ahead[i])])))
    cls.weekGoals = { [mondayOf(today())]: 'Close the unfinished topics before starting anything new.' }
  }
}
