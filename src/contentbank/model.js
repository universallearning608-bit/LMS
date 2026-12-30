/* Content Bank: the private and shared library that course materials and assessments draw from.
   Nothing here is ever shown to students. A resource reaches them only as a copy (or linked copy)
   placed in a course module, which the educator then publishes there.
   Records: resources, folders, collections, and data.bank (the one question repository). */
import { newQuestion, singleChoice } from '../assessments/model'
import { blankItem, uid } from '../content/model'

export { uid }

export const KINDS = {
  pdf: 'PDF', document: 'Document', presentation: 'Presentation', video: 'Video', audio: 'Audio', image: 'Image', diagram: 'Diagram',
  dataset: 'Dataset', code: 'Code', link: 'Link', note: 'Study notes', activity: 'Activity', discussion: 'Discussion', other: 'Other file',
}
const EXTENSIONS = {
  pdf: 'pdf', document: 'doc docx txt md rtf odt', presentation: 'ppt pptx odp key', video: 'mp4 webm mov mkv', audio: 'mp3 wav m4a ogg',
  image: 'png jpg jpeg gif webp', diagram: 'svg drawio vsdx', dataset: 'csv tsv json xlsx xls parquet', code: 'py js jsx ts java c cpp h ipynb sql html css sh r',
  other: 'zip h5p',
}
export const ACCEPT = Object.values(EXTENSIONS).join(' ').split(' ').map((e) => `.${e}`).join(',')
export const extension = (name = '') => (name.includes('.') ? name.split('.').pop().toLowerCase() : '')
export const kindOf = (name) => Object.keys(EXTENSIONS).find((k) => EXTENSIONS[k].split(' ').includes(extension(name))) ?? ''
export const formatOf = (r) => extension(r.name).toUpperCase() || KINDS[r.kind]

export const LEVELS = ['Easy', 'Medium', 'Hard']
export const ACCESS = { private: 'Private', users: 'Selected educators', department: 'Department', institution: 'Whole institution' }
export const COLLECTION_KINDS = { collection: 'Teaching collection', bundle: 'Topic bundle', template: 'Template' }

export const sizeText = (bytes = 0) => (bytes >= 1073741824 ? `${(bytes / 1073741824).toFixed(1)} GB` : bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : bytes ? `${Math.max(1, Math.round(bytes / 1024))} KB` : '0 KB')
export const dateText = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
export const tagList = (text) => [...new Set(String(text).split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))]

/* ---------- who may do what. `me` is { id, institutionId, department } ---------- */
export const ownerOf = (x, me) => x.owner ?? me.id
export const isMine = (x, me) => ownerOf(x, me) === me.id && (x.institutionId ?? me.institutionId) === me.institutionId
export function canSee(x, me) {
  if ((x.institutionId ?? me.institutionId) !== me.institutionId) return false
  if (isMine(x, me)) return true
  if (x.archivedAt) return false
  if (x.access === 'institution') return true
  if (x.access === 'department') return x.department === me.department
  return x.access === 'users' && (x.sharedWith ?? []).includes(me.id)
}

/* ---------- finding things ---------- */
export const titleOf = (x) => x.title ?? x.text
export const haystack = (x) => [x.title, x.text, x.description, x.subject, x.topic, x.name, x.url, x.ownerName, ...(x.tags ?? [])].filter(Boolean).join(' ').toLowerCase()
export const matches = (x, query) => query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => haystack(x).includes(w))
export const NO_FILTERS = { search: '', type: '', subject: '', topic: '', creator: '', tag: '', since: '' }
export function filtered(list, f) {
  const after = f.since ? new Date(Date.now() - Number(f.since) * 86400000).toISOString() : ''
  return list.filter((x) => matches(x, f.search) && (!f.type || (x.kind ?? x.type) === f.type) && (!f.subject || x.subject === f.subject) && (!f.topic || x.topic === f.topic)
    && (!f.creator || x.ownerName === f.creator) && (!f.tag || (x.tags ?? []).includes(f.tag)) && (!after || (x.created ?? '') >= after))
}
export const SORTS = { newest: 'Newest first', modified: 'Recently modified', used: 'Recently used', name: 'Name, A to Z', size: 'Largest first' }
export function sorted(list, by) {
  const key = { newest: 'created', modified: 'updated', used: 'usedAt' }[by]
  return [...list].sort((a, b) => (by === 'name' ? titleOf(a).localeCompare(titleOf(b)) : by === 'size' ? (b.size ?? 0) - (a.size ?? 0) : String(b[key] ?? '').localeCompare(String(a[key] ?? ''))))
}

/* ---------- storage: every stored file is counted once, however many records point to it ---------- */
const parts = (r) => [r, ...(r.versions ?? [])].filter((v) => v.size)
export function usage(resources, keep) {
  const seen = new Map()
  for (const r of resources.filter(keep)) for (const v of parts(r)) seen.set(v.fileId || v.data || `${r.id}:${v.size}`, v.size)
  return [...seen.values()].reduce((a, b) => a + b, 0)
}

export function duplicatesOf(candidate, resources) {
  return resources.filter((r) => r.id !== candidate.id && !r.archivedAt && (
    (candidate.hash && r.hash === candidate.hash) || (candidate.url && r.url === candidate.url)
    || (candidate.name && r.name === candidate.name && r.size === candidate.size)))
}
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export const sameQuestion = (q, bank) => bank.find((b) => b.id !== q.id && !b.archivedAt && plain(b.text) === plain(q.text) && plain(q.text))

/* ---------- versions ---------- */
const RESOURCE_PARTS = ['title', 'description', 'kind', 'fileId', 'data', 'name', 'size', 'url', 'content', 'hash', 'sample']
const QUESTION_PARTS = ['text', 'type', 'options', 'answer', 'pairs', 'tolerance', 'marks', 'explanation', 'details', 'image', 'language', 'starter']
export const snapshot = (x, question) => Object.fromEntries((question ? QUESTION_PARTS : RESOURCE_PARTS).filter((k) => x[k] !== undefined).map((k) => [k, structuredClone(x[k])]))
/* keeps the old state of x (before `next` replaces it) when something in it really changes */
export function withHistory(old, next, by, note, question = false) {
  const before = snapshot(old, question)
  if (JSON.stringify(before) === JSON.stringify(snapshot(next, question))) return next
  return { ...next, versions: [{ n: (old.versions?.[0]?.n ?? 0) + 1, at: old.updated ?? old.created, by, note, ...before }, ...(old.versions ?? [])].slice(0, 10) }
}

/* ---------- into and out of course materials ---------- */
const FILE_KINDS = ['pdf', 'document', 'presentation', 'video', 'audio', 'image', 'diagram', 'dataset', 'code', 'other']
export function fits(r, type) {
  if (type === 'note') return r.kind === 'note' || r.kind === 'pdf'
  if (type === 'video') return r.kind === 'video' || (r.kind === 'link' && /youtu\.?be|\.(mp4|webm|mov)(\?|$)/i.test(r.url))
  if (type === 'activity' || type === 'discussion') return r.kind === type
  return r.kind === 'link' || FILE_KINDS.includes(r.kind)
}
export const itemType = (r) => ({ note: 'note', video: 'video', activity: 'activity', discussion: 'discussion' }[r.kind] ?? 'resource')

/* the fields a course item takes from a resource */
export function itemFields(r, type) {
  const file = { fileId: r.fileId ?? '', name: r.name ?? '', size: r.size ?? 0, sample: Boolean(r.sample) }
  const c = structuredClone(r.content ?? {})
  if (type === 'note') return r.kind === 'note' ? { html: '', ...c, ...file } : { source: 'file', html: '', ...file }
  if (type === 'video') return r.kind === 'link' ? { ...c, source: 'link', url: r.url, fileId: '', name: '', size: 0, description: r.description } : { ...c, source: 'file', url: '', ...file, description: r.description }
  if (type === 'resource') return r.kind === 'link' ? { kind: 'link', url: r.url, about: r.description, fileId: '', name: '', size: 0 } : { kind: 'file', url: '', about: r.description, ...file }
  return c
}

/* what a course item becomes when it is saved to the Content Bank */
export function fromItem(item) {
  const { id, type, title, topic, status, publishAt, requires, linkId, fileId = '', name = '', size = 0, sample, ...content } = item
  const base = { title, description: content.about ?? content.description ?? content.instructions ?? content.prompt ?? '', fileId, name, size, sample, url: '' }
  if (type === 'note') return content.html ? { ...base, kind: 'note', content } : { ...base, kind: 'pdf' }
  if (type === 'video') return fileId || sample ? { ...base, kind: 'video', content: { chapters: content.chapters, transcript: content.transcript, length: content.length } } : { ...base, kind: 'link', url: content.url, content: { chapters: content.chapters, transcript: content.transcript } }
  if (type === 'resource') return content.kind === 'link' ? { ...base, kind: 'link', url: content.url } : { ...base, kind: kindOf(name) || 'other' }
  return { ...base, kind: type, content }
}

export const newItem = (r, type = itemType(r)) => ({ ...blankItem(type), title: r.title, ...itemFields(r, type) })

/* ---------- questions ---------- */
export const BANK_TYPES = ['mcq', 'multi', 'tf', 'short', 'long', 'blank', 'matching', 'numerical', 'image', 'code']
export const newBankQuestion = (subject = '') => ({ ...newQuestion(), subject, topic: '', level: 'Medium', tags: [] })
export const examType = (q) => (q.type === 'image' ? 'mcq' : q.type === 'written' ? (q.marks > 4 ? 'long' : 'short') : q.type)
/* an exam always holds its own copy, so editing the repository never changes a paper already set */
export function toExam(q) {
  const type = examType(q)
  const fresh = newQuestion(type)
  const copy = (k) => (q[k] === undefined || q[k] === null ? fresh[k] : structuredClone(q[k]))
  return { ...fresh, id: uid(), source: q.id, text: q.text, details: q.details ?? '', explanation: q.explanation ?? '', image: q.image ?? '', marks: q.marks,
    options: q.options?.length ? [...q.options] : fresh.options, answer: copy('answer'),
    ...(type === 'matching' ? { pairs: copy('pairs') } : {}), ...(type === 'numerical' ? { tolerance: q.tolerance ?? 0 } : {}), ...(type === 'code' ? { language: q.language, starter: q.starter ?? '' } : {}) }
}
export function fromExam(q, extra) {
  const { id, source, ...rest } = structuredClone(q)
  return { ...newBankQuestion(), ...rest, id: uid(), type: singleChoice(q) && q.image ? 'image' : q.type, ...extra }
}
