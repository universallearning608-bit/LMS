/* A class's curriculum, shared by both portals.
   doc = { objectives, clos, skip, own, targets (published only), map: {cloId: {targetId: 1|2|3}},
           units (with clos / topic.clos / topic.subClos), plan, assessments (with clos), files, reusedFrom }
   cls.curriculum = { draft: doc | null, versions: [doc + {version, publishedAt, note}] }
   Published versions are never edited: changes go into a draft that becomes the next version.
   cls.unitLinks = { [assignment, quiz or session id]: unit id } ties class work to units. */
import { blank as blankPost } from '../announcements/model'
import { uid } from '../content/model'
import { nowLocal } from '../portals/teacher/lib/grades'
import { blankClo, cloCode, institutionOutcomes, targetsOf } from './obe'

export const METHODS = ['Lecture', 'Practical', 'Tutorial', 'Seminar', 'Discussion', 'Project']
export const ASSESSMENT_TYPES = ['Internal test', 'Quiz', 'Assignment', 'Practical', 'Project', 'End-semester exam', 'Other']
export const SYLLABUS_TYPES = '.pdf,.docx,.xlsx'
export { syllabusBlob } from './report'

export const blankDoc = () => ({ objectives: [''], clos: [blankClo()], skip: [], own: [], map: {}, units: [], plan: [], assessments: [], files: [], reusedFrom: '' })
export const blankUnit = () => ({ id: uid(), title: '', hours: '', topics: [blankTopic()] })
export const blankTopic = () => ({ id: uid(), title: '', subtopics: [] })
export const blankWeek = (week) => ({ id: uid(), week, unitId: '', topic: '', method: 'Lecture', hours: '' })
export const blankAssessment = () => ({ id: uid(), name: '', type: 'Internal test', weight: '', when: '', clos: [] })

/* brings a curriculum saved before CLOs and multiple documents up to the current shape */
export function normalise(doc) {
  if (!doc) return doc
  const { outcomes, file, ...rest } = doc
  return {
    ...rest,
    clos: rest.clos ?? (outcomes ?? []).map((text) => ({ ...blankClo(), text })),
    files: rest.files ?? (file ? [{ ...file, category: 'Official syllabus' }] : []),
    skip: rest.skip ?? [], own: rest.own ?? [], map: rest.map ?? {},
  }
}

const lines = (list) => list.map((x) => x.trim()).filter(Boolean)
/* drops the empty rows an editor leaves behind, and links that point at them */
export function cleanDoc(source) {
  const doc = normalise(source)
  const clos = doc.clos.map((c) => ({ ...c, text: c.text.trim(), measure: (c.measure ?? '').trim() })).filter((c) => c.text)
  const known = (ids) => (ids ?? []).filter((id) => clos.some((c) => c.id === id))
  const topic = (t) => {
    const subtopics = lines(t.subtopics)
    const subClos = Object.fromEntries(subtopics.map((x) => [x, known(Object.entries(t.subClos ?? {}).find(([k]) => k.trim() === x)?.[1])]).filter(([, ids]) => ids.length))
    return { ...t, subtopics, clos: known(t.clos), subClos }
  }
  return {
    ...doc,
    objectives: lines(doc.objectives),
    clos,
    own: doc.own.map((t) => ({ ...t, code: t.code.trim(), text: t.text.trim() })).filter((t) => t.code && t.text),
    map: Object.fromEntries(clos.filter((c) => doc.map[c.id]).map((c) => [c.id, doc.map[c.id]])),
    units: doc.units.map((u) => ({ ...u, title: u.title.trim(), clos: known(u.clos), topics: u.topics.filter((t) => t.title.trim()).map(topic) })).filter((u) => u.title || u.topics.length),
    plan: doc.plan.filter((p) => p.topic.trim()),
    assessments: doc.assessments.filter((a) => a.name.trim()).map((a) => ({ ...a, clos: known(a.clos) })),
  }
}
export const isEmpty = (doc) => { const d = cleanDoc(doc); return ![d.files, d.objectives, d.clos, d.own, d.units, d.plan, d.assessments].some((x) => x.length) }
export const weightOf = (doc) => doc.assessments.filter((a) => a.name.trim()).reduce((n, a) => n + (Number(a.weight) || 0), 0)

/* what still stops students from being given this */
export function publishProblems(doc, programme) {
  const d = cleanDoc(doc)
  const out = []
  if (!d.files.length) {
    if (!d.objectives.length) out.push('Add at least one course objective, or upload a document.')
    if (!d.clos.length) out.push('Add at least one course learning outcome (CLO), or upload a document.')
    if (!d.units.length) out.push('Add at least one unit with a topic, or upload a document.')
  }
  const raw = normalise(doc)
  raw.clos.forEach((c, i) => { if (!c.text.trim() && (c.measure?.trim() || raw.clos.slice(i + 1).some((x) => x.text.trim()))) out.push(`Describe ${cloCode(i)}, or remove it.`) })
  if (raw.own.some((t) => Boolean(t.code.trim()) !== Boolean(t.text.trim()))) out.push('Give each PO and PSO you added both a code and a description.')
  const codes = [...institutionOutcomes(programme).filter((t) => !raw.skip.includes(t.id)), ...d.own].map((t) => t.code.toLowerCase())
  const twice = codes.find((c, i) => codes.indexOf(c) !== i)
  if (twice) out.push(`Two programme outcomes share the code ${twice.toUpperCase()}.`)
  if (d.units.some((u) => !u.title)) out.push('Give every unit a title.')
  if (d.units.some((u) => !u.topics.length)) out.push('Give every unit at least one topic.')
  if (d.assessments.length && weightOf(d) !== 100) out.push(`Assessment weights add up to ${weightOf(d)}%. They must total 100%.`)
  return out
}

export const versions = (cls) => cls.curriculum?.versions ?? []
export const latest = (cls) => versions(cls).at(-1) ?? null
export const draftOf = (cls) => cls.curriculum?.draft ?? null
const ensure = (cls) => (cls.curriculum ??= { draft: null, versions: [] })

export function startDraft(cls) {
  const c = ensure(cls)
  const { version, publishedAt, note, academicYear, targets, ...doc } = latest(cls) ?? {}
  c.draft ??= version ? structuredClone(normalise(doc)) : blankDoc()
}
export const saveDraft = (cls, doc) => { ensure(cls).draft = doc }
export function publishDoc(cls, doc, note = '') {
  const c = ensure(cls)
  const clean = cleanDoc(doc)
  c.versions.push({ ...structuredClone(clean), targets: structuredClone(targetsOf({ ...clean, targets: undefined }, cls.programme)), version: c.versions.length + 1, publishedAt: new Date().toISOString(), note: note.trim(), academicYear: cls.academicYear })
  c.draft = null
}

/* reuse in another class: new ids, so the two can change independently */
export function copyDoc(source, from) {
  const { version, publishedAt, note, academicYear, targets, ...doc } = structuredClone(normalise(source))
  const fresh = (list) => Object.fromEntries(list.map((x) => [x.id, uid()]))
  const unitIds = fresh(doc.units)
  const cloIds = fresh(doc.clos)
  const tags = (ids) => (ids ?? []).map((id) => cloIds[id]).filter(Boolean)
  return {
    ...doc,
    clos: doc.clos.map((c) => ({ ...c, id: cloIds[c.id] })),
    map: Object.fromEntries(Object.entries(doc.map).filter(([id]) => cloIds[id]).map(([id, row]) => [cloIds[id], row])),
    units: doc.units.map((u) => ({ ...u, id: unitIds[u.id], clos: tags(u.clos), topics: u.topics.map((t) => ({ ...t, id: uid(), clos: tags(t.clos), subClos: Object.fromEntries(Object.entries(t.subClos ?? {}).map(([k, ids]) => [k, tags(ids)])) })) })),
    plan: doc.plan.map((p) => ({ ...p, id: uid(), unitId: unitIds[p.unitId] ?? '' })),
    assessments: doc.assessments.map((a) => ({ ...a, id: uid(), clos: tags(a.clos) })),
    reusedFrom: from,
  }
}
/* the newest a class has to offer for reuse: what is published, otherwise the draft */
export const reusable = (cls) => latest(cls) ?? draftOf(cls)

/* a hidden Course materials module for each unit that has none yet; returns how many were added */
export function syncModules(cls, doc) {
  let added = 0
  for (const u of cleanDoc(doc).units) {
    if (!u.title || cls.modules.some((m) => m.unit === u.title)) continue
    cls.modules.push({ id: uid(), title: u.title, unit: u.title, week: `Week ${cls.modules.length + 1}`, requires: '', published: false, taught: false, topics: u.topics.map((t) => ({ id: uid(), title: t.title })), items: [] })
    added++
  }
  return added
}

export function announce(cls, by) {
  const version = latest(cls).version
  const title = version > 1 ? `Curriculum updated (version ${version})` : 'Curriculum published'
  const body = `The curriculum for ${cls.subject} is now on your dashboard.`
  const id = uid()
  cls.posts.push({ ...blankPost(), id, group: id, type: 'announcement', category: 'Study Materials and Academic Updates', title, body, html: `<p>${body}</p>`.replace(/&/g, '&amp;'), by, at: nowLocal(), pinned: false, locked: false, replies: [] })
}
