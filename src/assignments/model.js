/* Assignment rules shared by the faculty and student sides. Everything is local; nothing is sent anywhere. */
import { nowLocal } from '../portals/teacher/lib/grades'
import { download } from '../portals/teacher/lib/office'
import { toast } from '../portals/teacher/services/notify'
import { uid } from '../content/model'
import { readFile } from '../portals/teacher/services/teacherApi'

export const KINDS = ['Written work', 'Research', 'Project', 'Practical/Lab work', 'Case Study', 'Presentation', 'Programming/Coding']
export const FORMATS = [
  ['pdf', 'PDF', ['pdf']], ['word', 'Word', ['doc', 'docx']], ['slides', 'PowerPoint', ['ppt', 'pptx']], ['sheet', 'Excel', ['xls', 'xlsx', 'csv']],
  ['image', 'Images', ['png', 'jpg', 'jpeg', 'gif', 'webp']], ['code', 'Code and text', ['txt', 'md', 'py', 'java', 'c', 'cpp', 'js', 'ipynb']], ['zip', 'ZIP', ['zip']],
]
export const MODES = [['files', 'Files'], ['text', 'Written response'], ['both', 'Files and written response']]
export const MATERIAL_ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.gif,.webp,.txt,.zip'

export const extension = (name) => name.split('.').pop().toLowerCase()
export const acceptOf = (a) => FORMATS.filter(([id]) => a.formats.includes(id)).flatMap(([, , list]) => list.map((x) => `.${x}`)).join(',')
export const formatNames = (a) => FORMATS.filter(([id]) => a.formats.includes(id)).map(([, name]) => name).join(', ')
export const sizeText = (n = 0) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

/* why a file cannot be added to a submission, or '' when it can */
export function fileProblem(a, file) {
  if (!acceptOf(a).split(',').includes(`.${extension(file.name)}`)) return `${file.name}: only ${formatNames(a)} files are accepted.`
  if (file.size > a.maxMB * 1048576) return `${file.name} is larger than ${a.maxMB} MB.`
  return ''
}

export function newAssignment(cls) {
  const due = new Date(Date.now() + 7 * 86400000).toLocaleDateString('en-CA')
  return {
    title: '', subject: cls.subject, kind: 'Written work', topics: '', brief: '', objectives: '', instructions: '',
    max: 20, rubric: [], refs: [], links: [],
    due: `${due}T23:59`, allowLate: false, maxMB: 10, formats: ['pdf', 'word'], attempts: 1, group: false, groupSize: 3, resubmit: false, mode: 'files', plagiarism: false,
    published: true, publishAt: '',
  }
}

/* older assignments get the newer settings without losing what they had */
export function normalise(a, cls) {
  const types = a.types ?? []
  const base = newAssignment(cls)
  const text = types.includes('Text entry')
  const files = !types.length || types.includes('File upload')
  Object.assign(a, { ...base, mode: text && files ? 'both' : text ? 'text' : 'files', attempts: a.multiple ? 3 : 1, ...a })
  a.rubric ??= []
  a.work ??= {}
  a.drafts ??= {}
  a.reminders ??= {}
  if (a.gradesPublished) for (const w of Object.values(a.work)) if (w.marks != null) w.released = true
  return a
}

/* the students who hand in together; on an individual assignment, just this one */
export function groupOf(cls, a, sid) {
  if (!a.group) return [sid]
  const ids = cls.students.filter((s) => s.status === 'active').map((s) => s.id)
  const at = ids.indexOf(sid)
  if (at < 0) return [sid]
  const start = at - (at % a.groupSize)
  return ids.slice(start, start + a.groupSize)
}
export const groupNumber = (cls, a, sid) => Math.floor(cls.students.filter((s) => s.status === 'active').findIndex((s) => s.id === sid) / a.groupSize) + 1

export const isLate = (a, w) => Boolean(w) && w.at > a.due
export const isReleased = (w) => Boolean(w?.released) && w.marks != null

export function statusOf(a, w) {
  if (!w || w.returned) return 'Pending'
  if (isReleased(w)) return 'Evaluated'
  if (w.marks != null || w.reviewing) return 'Under Evaluation'
  return isLate(a, w) ? 'Late' : 'Submitted'
}
export const TONE = { Pending: 'warn', Submitted: 'good', Late: 'bad', 'Under Evaluation': 'plain', Evaluated: 'good' }

/* what the student may do now: '' means they can hand in, otherwise the reason they cannot */
export function blocked(a, w) {
  if (w?.returned) return ''
  const closed = nowLocal() > a.due && !a.allowLate
  if (!w) return closed ? 'The deadline has passed and late work is not accepted.' : ''
  if (isReleased(w)) return !a.resubmit ? 'This has been evaluated. Resubmission is not open.' : closed ? 'The deadline has passed.' : ''
  if (w.marks != null || w.reviewing) return 'Your teacher is evaluating this submission.'
  if ((w.attempt ?? 1) >= a.attempts) return 'You have used every submission attempt.'
  return closed ? 'The deadline has passed.' : ''
}

/* hand in for a student and, on a group assignment, for their whole group */
export function handIn(cls, a, sid, { text, files }) {
  const before = a.work[sid]
  const history = before ? [...(before.history ?? []), { at: before.at, text: before.text ?? '', files: before.files ?? [], marks: before.marks, feedback: before.feedback, returned: before.returned?.note }] : []
  const work = { at: nowLocal(), text, files, marks: null, feedback: '', annotations: {}, released: false, attempt: (before?.attempt ?? (before ? 1 : 0)) + 1, history, by: sid, ref: `SUB-${uid().slice(0, 6).toUpperCase()}`, similarity: a.plagiarism ? 3 + Math.floor(Math.random() * 25) : null }
  const ids = groupOf(cls, a, sid)
  for (const id of ids) a.work[id] = structuredClone(work)
  delete a.drafts[ids[0]]
}

/* A small but real PDF, so that sample documents open anywhere once downloaded. */
function makePdf(lines) {
  const safe = (s) => s.replace(/[^\x20-\x7e]/g, '-').replace(/[\\()]/g, '\\$&')
  const rows = lines.flatMap((l) => l.match(/.{1,88}(\s|$)|.{1,88}/g) ?? ['']).slice(0, 48)
  const body = `BT /F1 11 Tf 56 780 Td 15 TL ${rows.map((l) => `(${safe(l)}) Tj T*`).join(' ')} ET`
  const objects = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 5 0 R>>>>/Contents 4 0 R>>', `<</Length ${body.length}>>stream\n${body}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']
  let out = '%PDF-1.4\n'
  const at = objects.map((o, i) => { const here = out.length; out += `${i + 1} 0 obj${o}endobj\n`; return here })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
  return new Blob([out], { type: 'application/pdf' })
}

export const sampleFile = (name, text) => ({ fileId: `sample-${uid()}`, name, size: 1200 + text.length * 40, sample: text })

export async function fileBlob(f) {
  if (f.sample != null) return extension(f.name) === 'pdf' ? makePdf(f.sample.split('\n')) : new Blob([f.sample], { type: 'text/plain' })
  return readFile(f.fileId).catch(() => null)
}
export async function downloadFile(f) {
  const blob = await fileBlob(f)
  if (!blob) return toast('That file is not stored in this browser.', 'bad')
  download(f.name, blob)
}
