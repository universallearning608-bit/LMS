/* Made-up announcements so that every category, status and view count has something to show. */
import { uid } from '../content/model'

const at = (days, time = '09:30') => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.toLocaleDateString('en-CA')}T${time}` }
const file = (name, sample) => ({ fileId: `sample-${uid()}`, name, size: sample.length, sample })

export function addAnnouncements(data) {
  data.classes.forEach((c, k) => {
    const students = c.students.filter((s) => s.status === 'active')
    const views = (share) => Object.fromEntries(students.slice(1).filter((_, i) => (i + k) % share !== 0).map((s) => [s.id, new Date().toISOString()]))
    for (const p of c.posts) if (p.type === 'announcement') {
      p.category ??= /exam|assessment/i.test(p.title) ? 'Examination and Quiz Updates' : /online|moved|cancel/i.test(p.title) ? 'Class Cancellation or Rescheduling' : 'General Information'
      p.priority ??= 'Normal'
      p.attachments ??= []
      p.links ??= []
      p.views ??= views(3)
    }
    if (c.status !== 'published') return
    const add = (title, category, priority, message, days, more = {}) => c.posts.push({
      id: `${c.id}-a-${uid()}`, type: 'announcement', title, category, priority, body: message, html: `<p>${message}</p>`, by: 'Dr. Meera Iyer', at: at(days), publishAt: '', date: at(days).slice(0, 10), expires: '',
      links: [], attachments: [], pinned: false, draft: false, archived: false, views: days <= 0 ? views(4) : {}, locked: false, resolved: false, replies: [], ...more,
    })
    add(`${c.subject}: reading for next week`, 'Study Materials and Academic Updates', 'Normal', `The reading list and notes for the next ${c.subject} unit are attached. Please read them before the lecture.`, -6,
      { attachments: [file(`${c.code} reading list.txt`, `${c.subject}\n\n1. Lecture notes for the next unit\n2. Textbook chapter and exercises\n3. Previous year questions`)] })
    add(`Assignment submission closes soon`, 'Assignment and Submission Reminders', 'Important', `Submit your ${c.subject} assignment from the Tasks page before the deadline. Late submissions follow the late policy set for the task.`, -2)
    if (k === 0) add('Practical moved to Lab 2 today', 'Urgent Announcements', 'Urgent', 'Today’s practical will be held in Lab 2 at 2:00 PM. Carry your record notebook.', 0, { pinned: true })
    if (k === 1) add('Internal assessment 2 begins on 4 January', 'Examination and Quiz Updates', 'Important', 'Units 3 and 4 are included. Seating will be shared a day before.', -1, { links: [{ id: uid(), label: 'Exam guidelines', url: 'https://example.edu/exam-guidelines' }] })
    add('New Year holiday on 1 January', 'Holiday and Academic Calendar Updates', 'Normal', 'There are no classes on 1 January.', 1, { publishAt: at(1, '09:00'), date: at(1).slice(0, 10) })
    add('Revision class plan', 'General Information', 'Normal', 'Draft of the revision topics, to be confirmed.', 0, { draft: true, views: {} })
    add('Lab groups for this semester', 'Other', 'Normal', 'Lab groups are final. Contact me if your name is missing.', -70, { archived: true })
  })
}
