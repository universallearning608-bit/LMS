/* Where the faculty portal keeps its data. There is no server yet: records are saved in this browser
   (localStorage) and uploaded files in IndexedDB. Swap these functions for API calls later. */
import { useSyncExternalStore } from 'react'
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

/* change one class and note it in that class's activity log */
export function updateClass(id, change, note) {
  update((s) => {
    const cls = s.classes.find((c) => c.id === id)
    change(cls, s)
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
    students: [], modules: [], progress: {}, sessions: [], assignments: [], exams: [], posts: [], reviews: [], moderation: {}, log: [],
  }
}

/* copy the teaching plan of another class, without its people or marks */
export function fromTemplate(cls, source) {
  const modules = structuredClone(source.modules)
  const ids = Object.fromEntries(modules.map((m) => [m.id, uid()]))
  cls.modules = modules.map((m) => ({ ...m, id: ids[m.id], requires: ids[m.requires] ?? '', published: false, taught: false, items: m.items.map((i) => ({ ...i, status: 'draft', publishAt: '' })) }))
  cls.assignments = source.assignments.map((a) => ({ ...structuredClone(a), id: uid(), published: false, work: {}, drafts: {}, reminders: {} }))
  cls.exams = source.exams.map((e) => ({ ...structuredClone(e), id: uid(), published: false, results: false, publishAt: '', work: {} }))
  cls.rules = { ...structuredClone(source.rules), released: false }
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

export const usedBytes = (cls) => cls.modules.flatMap((m) => m.items).reduce((n, i) => n + (i.size ?? 0), 0)
