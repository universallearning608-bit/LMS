/* How an academic class is named. Every page uses these, so a class reads the same everywhere.
   A class is a group of students taking one subject. When and where it meets is a timetable session. */
export const years = ['First Year', 'Second Year', 'Third Year', 'Fourth Year', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
const roman = { 'First Year': 'I', 'Second Year': 'II', 'Third Year': 'III', 'Fourth Year': 'IV' }

/* "Data Structures – CSE III Year – Section A" */
export const classTitle = (c) => (c.name.toLowerCase().includes(c.subject.toLowerCase()) ? c.name : `${c.subject} – ${c.name}`)
/* "CSE III-A" */
export const group = (c) => `${c.programme.replace(/^\S+\s+/, '') || c.programme} ${roman[c.year] ?? c.year}-${c.section}`
export const classOption = (c) => [c.id, classTitle(c)]
