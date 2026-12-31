/* Where the faculty portal keeps its data. There is no server yet: records are saved in this browser
   (localStorage) and uploaded files in IndexedDB. Swap these functions for API calls later. */
import { useSyncExternalStore } from 'react'
import { overdue, settle } from '../../../assessments/model'
import { copyDoc, reusable } from '../../../curriculum/model'
import { examResult, gradeItems, moderationFor } from '../lib/grades'
import { toast } from './notify'
import { seed } from './seed'
import { faculty, tenant } from './tenant'
import { upgrade } from './upgrade'

const KEY = 'learnivora-faculty-v1'
let state = load()
const listeners = new Set()

/* another tab (say, a student answering a quiz) saved: take its copy, so neither overwrites the other */
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  state = load()
  listeners.forEach((l) => l())
})

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.classes) return upgrade(saved)
  } catch { /* unreadable or blocked storage: start from the sample */ }
  return upgrade(seed())
}

export const uid = () => Math.random().toString(36).slice(2, 10)
export const joinCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('')

export function update(change) {
  const next = structuredClone(state)
  change(next)
  state = next
  let saved = true
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { saved = false }
  listeners.forEach((l) => l())
  if (!saved) toast('This browser could not save the change.', 'bad')
}

/* every mark that exists in a class, so that any change to one can be recorded whatever screen made it */
function markSheet(cls) {
  const out = new Map()
  for (const item of gradeItems(cls)) {
    const source = item.kind === 'exam' ? cls.exams.find((e) => e.id === item.id) : cls.assignments.find((a) => a.id === item.id)
    for (const sid of Object.keys(source.work)) {
      const raw = item.kind === 'exam' ? examResult(source, sid).score : item.raw(sid)
      out.set(`${item.id}|${sid}`, { sid, item: item.id, title: item.title, max: item.max, mark: raw == null ? null : Math.round(Math.min(item.max, Math.max(0, raw - item.penalty(sid) + moderationFor(cls, item.id, sid))) * 100) / 100 })
    }
  }
  return out
}
function record(cls, before, reason) {
  const after = markSheet(cls)
  const at = new Date().toISOString()
  const changes = []
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(key)
    const b = after.get(key)
    if ((a?.mark ?? null) === (b?.mark ?? null) || !cls.students.some((s) => s.id === (b ?? a).sid)) continue
    const x = b ?? a
    changes.push({ at, sid: x.sid, item: x.item, title: x.title, max: x.max, from: a?.mark ?? null, to: b?.mark ?? null, reason })
  }
  if (changes.length) cls.history = [...changes, ...(cls.history ?? [])].slice(0, 1000)
}

/* change one class and note it in that class's activity log. `reason` is kept with any mark that changes. */
export function updateClass(id, change, note, reason) {
  update((s) => {
    const cls = s.classes.find((c) => c.id === id)
    const before = markSheet(cls)
    change(cls, s)
    record(cls, before, reason || note || 'Marked automatically')
    if (note) toast(note)
    if (note) cls.log = [{ at: new Date().toISOString(), text: note }, ...cls.log].slice(0, 300)
  })
}

/* the admin creates teacher accounts; a teacher creates classes and only ever sees their own at their own institution */
let seen = null
let view = null
function scoped() {
  if (seen !== state) {
    seen = state
    view = { ...state, classes: state.classes.filter((c) => c.institutionId === tenant.id && c.facultyId === faculty.id) }
  }
  return view
}
export function useData() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, scoped)
}
/* every class in the store, not only the signed-in teacher's: the college admin oversees them all */
export function useAllData() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
}
/* submits attempts whose time ran out while no screen was open; called when either portal is opened */
export function settleExpired() {
  for (const c of state.classes) if (c.exams.some((e) => overdue(e).length)) updateClass(c.id, settle, undefined, 'Submitted automatically when time ran out')
}

export function resetData() {
  update((s) => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, upgrade(seed())) })
}

const tones = ['mint', 'sky', 'butter', 'lilac']

export function blankClass(details, count) {
  return {
    campus: '', department: '', programme: '', year: 'First Year', semester: '', section: '',
    academicYear: tenant.academicYear, description: '', capacity: 60, expected: 60,
    ...details,
    id: uid(), institutionId: tenant.id, facultyId: faculty.id, status: 'draft', joinCode: joinCode(), selfEnrol: false, tone: tones[count % tones.length],
    storageMB: 500, maxFileMB: 25,
    rules: { shortage: 75, pass: 50, weights: { assignment: 40, exam: 60, attendance: 0 }, released: false },
    students: [], modules: [], progress: {}, sessions: [], assignments: [], exams: [], posts: [], reviews: [], moderation: {}, adjust: {}, history: [], log: [],
  }
}

/* copy the teaching plan of another class, without its people or marks */
export function fromTemplate(cls, source, parts = { materials: true, assignments: true, assessments: true, curriculum: true }) {
  const modules = parts.materials ? structuredClone(source.modules) : []
  const ids = Object.fromEntries(modules.map((m) => [m.id, uid()]))
  cls.modules = modules.map((m) => ({ ...m, id: ids[m.id], requires: ids[m.requires] ?? '', published: false, taught: false, items: m.items.map((i) => ({ ...i, status: 'draft', publishAt: '' })) }))
  cls.assignments = (parts.assignments ? source.assignments : []).map((a) => ({ ...structuredClone(a), id: uid(), published: false, work: {}, drafts: {}, reminders: {}, ext: {} }))
  cls.exams = (parts.assessments ? source.exams : []).map((e) => ({ ...structuredClone(e), id: uid(), published: false, results: false, publishAt: '', work: {}, events: {}, extra: {}, until: {} }))
  cls.rules = { ...structuredClone(source.rules), released: false }
  cls.prerequisites = [...(source.prerequisites ?? [])]
  const doc = parts.curriculum && reusable(source)
  if (doc) cls.curriculum = { draft: copyDoc(doc, `${source.subject}, ${source.academicYear}`), versions: [] }
  return cls
}

/* uploaded files */
function store(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('learnivora-files', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('files')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('files', mode)
      const request = run(tx.objectStore('files'))
      tx.oncomplete = () => { open.result.close(); resolve(request.result) }
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error) }
    }
  })
}
export async function saveFile(file) {
  const id = uid()
  await store('readwrite', (s) => s.put(file, id))
  return { fileId: id, name: file.name, size: file.size }
}
export const readFile = (id) => store('readonly', (s) => s.get(id))

export const deleteFile = (id) => store('readwrite', (s) => s.delete(id))

export const usedBytes = (cls) => cls.modules.flatMap((m) => m.items).reduce((n, i) => n + (i.size ?? 0), 0)
