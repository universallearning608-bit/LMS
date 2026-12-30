/* What publishing does to a course. A server would do this, with a real reviewer. */
import { updateCourse } from '../../../../courses/store'

function release(course, content) {
  course.live = structuredClone(content)
  course.version += 1
  course.versions = [...course.versions, { n: course.version, at: new Date().toISOString(), content: structuredClone(content) }].slice(-8)
  course.status = 'published'
  course.listed = true
  course.submitted = null
  course.reviewNote = ''
}

/* public courses are reviewed first; the version already in the gallery stays up meanwhile */
export const publish = (id) => updateCourse(id, (c) => {
  if (c.content.settings.visibility !== 'public') return release(c, c.content)
  c.status = 'review'
  c.submitted = structuredClone(c.content)
  c.reviewNote = ''
})
export const approve = (id) => updateCourse(id, (c) => release(c, c.submitted ?? c.content))
export const sendBack = (id, note) => updateCourse(id, (c) => { c.status = c.listed ? 'published' : 'draft'; c.submitted = null; c.reviewNote = note })
export const unpublish = (id) => updateCourse(id, (c) => { c.status = 'draft'; c.listed = false; c.submitted = null })
