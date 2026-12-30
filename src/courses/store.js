/* Independent courses, saved in this browser apart from class data. Replace with API calls later. */
import { useSyncExternalStore } from 'react'
import { seedCourses } from './sample'

const KEY = 'learnivora-courses-v1'
const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.courses) return saved
  } catch { /* unreadable or blocked storage: start from the sample */ }
  return seedCourses()
}
let state = load()
const listeners = new Set()
const tell = () => listeners.forEach((l) => l())

window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); tell() } })

/* returns false when the browser would not keep it */
export function update(change) {
  const next = structuredClone(state)
  change(next)
  state = next
  let saved = true
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { saved = false }
  tell()
  return saved
}
export const updateCourse = (id, change) => update((s) => {
  const course = s.courses.find((c) => c.id === id)
  change(course, s)
  course.updatedAt = new Date().toISOString()
})
export const useCourses = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
