/* Made-up conversations, and the "seen" mark on messages written before it existed. */
const at = (days, time) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.toLocaleDateString('en-CA')}T${time}` }
const t = (text, days, time, more) => ({ from: 'me', text, at: at(days, time), read: true, seen: true, ...more })
const s = (text, days, time, more) => ({ from: 'them', text, at: at(days, time), read: true, ...more })

export function addChats(data) {
  for (const list of Object.values(data.threads)) for (const m of list) if (m.from === 'me') m.seen ??= true
  const students = (classId) => data.classes.find((c) => c.id === classId)?.students.filter((x) => x.status === 'active') ?? []
  const add = (student, ...messages) => { if (student) data.threads[student.id] = [...messages, ...(data.threads[student.id] ?? [])].sort((a, b) => a.at.localeCompare(b.at)) }
  const all = data.classes.flatMap((c) => c.students)
  const demo = all.find((x) => x.register === 'SC2024CS014')
  const notes = 'Rotation cases\n\n1. Left-left\n2. Right-right\n3. Left-right\n4. Right-left'
  add(demo,
    s('Good morning, ma’am. Could you explain when a double rotation is needed?', -2, '10:05'),
    t('When the new node is on the inner side of the heavy child. These notes show all four cases.', -2, '11:20', { files: [{ fileId: 'sample-rotations', name: 'AVL rotation cases.txt', size: notes.length, sample: notes }] }),
    s('Thank you, this helps.', -2, '11:32'),
    t('Do bring your record notebook to the practical.', 0, '09:10', { seen: false }))
  const [, b, c, d] = students('dsa-a')
  add(b, t('Your last submission was well organised.', -4, '16:00'), s('Thank you, ma’am! 😊', -4, '16:25'))
  add(c, t('I noticed you missed a few practicals. Is everything all right?', -1, '14:00'), s('Sorry ma’am, I had a clash with the sports practice. Can I attend the Lab 2 batch?', -1, '18:40', { read: false }))
  add(d, s('Ma’am, is the reading list part of the internal assessment?', 0, '08:50', { read: false }))
  const [n1, n2] = students('cn-a')
  add(n1, s('Can I get an extension of one day for the assignment?', -12, '12:00'), t('Yes, submit it by tomorrow evening.', -12, '13:15'))
  add(n2, s('Good evening ma’am, I have uploaded the lab record.', -3, '19:05', { read: false }))
  if (demo) data.threads[`nair:${demo.register}`] = [
    t('Lab records are due before the internal assessment.', -1, '14:30'),
    t('Can you confirm that yours is complete?', 0, '10:40', { seen: false }),
  ]
}
