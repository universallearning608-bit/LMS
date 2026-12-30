/* Announcement rules shared by both portals. An announcement is a post on one class: cls.posts[], type 'announcement'. */
import { nowLocal, today } from '../portals/teacher/lib/grades'
import { uid } from '../content/model'

export const CATEGORIES = ['General Information', 'Class Cancellation or Rescheduling', 'Examination and Quiz Updates', 'Assignment and Submission Reminders', 'Study Materials and Academic Updates', 'Important Notices', 'Holiday and Academic Calendar Updates', 'Urgent Announcements', 'Other']
export const PRIORITIES = ['Normal', 'Important', 'Urgent']
export const priorityTone = { Normal: 'plain', Important: 'warn', Urgent: 'bad' }
export const statusTone = { Published: 'good', Scheduled: 'warn', Draft: 'plain', Archived: 'plain' }

export const statusOf = (p) => (p.archived ? 'Archived' : p.draft ? 'Draft' : p.publishAt > nowLocal() ? 'Scheduled' : 'Published')
export const expired = (p) => Boolean(p.expires) && p.expires < today()
/* what students can see */
export const isLive = (p) => statusOf(p) === 'Published' && !expired(p)
export const announcements = (cls) => cls.posts.filter((p) => p.type === 'announcement')
export const published = (cls) => announcements(cls).filter((p) => statusOf(p) === 'Published')
export const dateOf = (p) => p.date || (p.publishAt || p.at || '').slice(0, 10)
/* pinned first, then newest */
export const order = (a, b) => Number(b.pinned) - Number(a.pinned) || (b.publishAt || b.at).localeCompare(a.publishAt || a.at)
export const validLink = (url) => /^https?:\/\/\S+\.\S+$/i.test(url.trim())

export function plainText(html) {
  const doc = new DOMParser().parseFromString(String(html).replace(/<(br|\/p|\/li|\/h\d|\/div|\/tr)[^>]*>/gi, '$&\n'), 'text/html')
  return doc.body.textContent.replace(/\n{3,}/g, '\n\n').trim()
}

export const blank = () => ({ id: uid(), category: '', title: '', html: '', priority: 'Normal', attachments: [], links: [], date: today(), expires: '', mode: 'now', publishAt: '' })
