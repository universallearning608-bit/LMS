/* Learning content shared by the faculty and student portals: types, visibility, progress and marking.
   Content lives in cls.modules[].items; what each student did lives in cls.progress[studentId][itemId]. */
export const uid = () => Math.random().toString(36).slice(2, 10)

export const TYPES = {
  note: { short: 'Notes', label: 'Study notes', blurb: 'Formatted notes with tables, equations, diagrams and PDF' },
  video: { short: 'Videos', label: 'Video lesson', blurb: 'Lecture with description, transcript and chapters' },
  resource: { short: 'Resources', label: 'Learning resource', blurb: 'PDF, slides, documents, spreadsheets, papers and links' },
  activity: { short: 'Activities', label: 'Interactive activity', blurb: 'Flashcards, matching, coding exercise or simulation' },
  discussion: { short: 'Discussions', label: 'Discussion and reflection', blurb: 'Discussion prompt, student questions or reflection' },
}
export const ACTIVITY_KINDS = { flashcards: 'Flashcards', matching: 'Matching', coding: 'Coding exercise', simulation: 'Simulation' }
export const PROMPT_KINDS = { discussion: 'Discussion prompt', question: 'Student questions', reflection: 'Reflection (private to you)' }
export const SIMULATIONS = { search: 'Binary search, step by step', sort: 'Bubble sort, step by step', stack: 'Stack and queue' }

const now = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }
export const isLive = (item) => item.status === 'published' || (item.status === 'scheduled' && item.publishAt <= now())
export const liveItems = (module) => (module.published ? module.items.filter(isLive) : [])
export const statusOf = (item) => (isLive(item) ? 'published' : item.status)

export function blankItem(type) {
  const base = { id: uid(), type, title: '', topic: '', status: 'draft', publishAt: '', requires: '' }
  return { ...base, ...{
    note: { html: '' },
    video: { url: '', description: '', transcript: '', chapters: [], length: 0 },
    resource: { kind: 'file', url: '', about: '' },
    activity: { kind: 'flashcards', instructions: '', cards: [{ id: uid(), front: '', back: '' }], pairs: [{ id: uid(), left: '', right: '' }, { id: uid(), left: '', right: '' }], starter: 'function solve(input) {\n  // write your code here\n}\n', tests: [{ id: uid(), call: '', expect: '' }], sim: 'search' },
    discussion: { kind: 'discussion', prompt: '' },
  }[type] }
}

/* what still has to be filled in before students can be given this */
export function problem(item) {
  if (!item.title.trim()) return 'Add a title.'
  if (item.type === 'note' && !item.html.replace(/<(?!img|span data|figure)[^>]*>/g, '').trim() && !item.fileId) return 'Write the notes or attach a PDF.'
  if (item.type === 'video' && !item.url && !item.fileId && !item.sample) return 'Upload a recording or paste a video link.'
  if (item.type === 'resource' && (item.kind === 'link' ? !/^https?:\/\/\S+$/i.test(item.url) : !item.fileId && !item.sample)) return item.kind === 'link' ? 'Paste a link starting with http:// or https://' : 'Choose a file.'
  if (item.type === 'activity') {
    if (item.kind === 'flashcards' && (!item.cards.length || item.cards.some((c) => !c.front.trim() || !c.back.trim()))) return 'Fill in both sides of every card.'
    if (item.kind === 'matching' && (item.pairs.length < 2 || item.pairs.some((p) => !p.left.trim() || !p.right.trim()))) return 'Add at least two complete pairs.'
    if (item.kind === 'coding' && (!item.instructions.trim() || !item.tests.length || item.tests.some((t) => !t.call.trim() || !t.expect.trim()))) return 'Add the task and complete every test case.'
  }
  if (item.type === 'discussion' && !item.prompt.trim()) return 'Write the prompt.'
  return ''
}

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
export const autoMarked = (q) => ['mcq', 'multi', 'tf', 'blank', 'numerical', 'matching'].includes(q.type)
export function correct(q, answer) {
  if (q.type === 'multi') return Array.isArray(answer) && answer.length === q.answer.length && q.answer.every((i) => answer.includes(i))
  if (q.type === 'numerical') return String(answer ?? '').trim() !== '' && Math.abs(Number(answer) - Number(q.answer)) <= Number(q.tolerance || 0) + 1e-9
  if (q.type === 'matching') return Array.isArray(answer) && q.pairs.every((p, i) => answer[i] === p.right)
  if (q.type === 'blank') return String(q.answer).split('|').some((a) => norm(a) === norm(answer))
  return answer === q.answer
}
export const record = (cls, sid, iid) => cls.progress?.[sid]?.[iid]
export function completion(cls, sid) {
  const items = cls.modules.flatMap(liveItems)
  const done = items.filter((i) => record(cls, sid, i.id)?.done).length
  const opened = items.filter((i) => record(cls, sid, i.id)?.opened).length
  const last = Object.values(cls.progress?.[sid] ?? {}).map((r) => r.at).filter(Boolean).sort().at(-1) ?? ''
  return { total: items.length, done, opened, percent: items.length ? Math.round((done / items.length) * 100) : 0, last }
}

/* why a student cannot open this yet, or '' */
export function lockedBy(cls, module, item, sid) {
  const before = cls.modules.find((m) => m.id === module.requires)
  if (before && liveItems(before).some((i) => !record(cls, sid, i.id)?.done)) return `Finish “${before.title}” first`
  const need = cls.modules.flatMap((m) => m.items).find((i) => i.id === item.requires)
  if (need && isLive(need) && !record(cls, sid, need.id)?.done) return `Finish “${need.title}” first`
  return ''
}
