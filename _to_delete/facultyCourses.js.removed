import { courses, student } from '../data'

/* Classes a teacher has published in the faculty portal with this student on the roll. There is no server yet,
   so they are read from the faculty portal's saved data in this browser. Replace with an API call later. */
export function facultyCourses() {
  try {
    const { classes } = JSON.parse(localStorage.getItem('learnivora-faculty-v1'))
    const register = student.register.toLowerCase()
    return classes
      .filter((c) => c.status === 'published'
        && c.students.some((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
        && !courses.some((own) => own.code.toLowerCase() === c.code.trim().toLowerCase()))
      .map((c) => {
        const modules = c.modules.filter((m) => m.published)
        return {
          id: c.id, name: c.subject, code: c.code, teacher: 'Dr. Meera Iyer', art: 'browser',
          total: modules.length, done: modules.filter((m) => m.taught).length,
          next: modules.find((m) => !m.taught)?.title ?? 'No modules yet', titles: modules.map((m) => m.title),
        }
      })
  } catch {
    return [] // nothing saved, or storage is blocked
  }
}
