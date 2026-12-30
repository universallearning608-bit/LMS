/* Every Content Bank action. With a server each of these becomes a request, and the same checks
   (institution, ownership, sharing) must be made there: the checks here only shape the screens. */
import { useMemo } from 'react'
import { canSee, fromItem, isMine, itemFields, itemType, newItem, snapshot, uid, usage, withHistory } from '../../../contentbank/model'
import { confirm, toast } from './notify'
import { deleteFile, readFile, saveFile, update, useData } from './teacherApi'
import { faculty, tenant } from './tenant'

export const me = { id: faculty.id, name: faculty.name, department: faculty.department, institutionId: tenant.id }
const now = () => new Date().toISOString()
const LISTS = { r: 'resources', q: 'bank', c: 'collections', f: 'folders' }
const stamp = () => ({ id: uid(), institutionId: me.institutionId, owner: me.id, ownerName: me.name, department: me.department, access: 'private', sharedWith: [], tags: [], created: now(), updated: now(), versions: [] })

/* records made before the Content Bank carry no owner: they are this teacher's */
const complete = (x) => ({ owner: me.id, ownerName: me.name, institutionId: me.institutionId, department: me.department, access: 'private', sharedWith: [], tags: [], ...x })

export function useBank() {
  const data = useData()
  return useMemo(() => {
    const visible = (list = []) => list.map(complete).filter((x) => canSee(x, me))
    const live = (list) => list.filter((x) => !x.archivedAt)
    const all = { resources: visible(data.resources), questions: visible(data.bank), collections: visible(data.collections) }
    const resources = live(all.resources)
    const questions = live(all.questions)
    const collections = live(all.collections)
    return {
      resources, questions, collections,
      mine: resources.filter((x) => isMine(x, me)),
      myQuestions: questions.filter((x) => isMine(x, me)),
      myCollections: collections.filter((x) => isMine(x, me)),
      folders: (data.folders ?? []).filter((f) => isMine(f, me)),
      archived: [['r', all.resources], ['q', all.questions], ['c', all.collections]].flatMap(([t, list]) => list.filter((x) => x.archivedAt).map((x) => ({ ...x, t }))),
      classes: data.classes.filter((c) => c.status !== 'archived'),
      storage: {
        mine: usage((data.resources ?? []).map(complete), (r) => isMine(r, me)),
        institution: usage((data.resources ?? []).map(complete), (r) => r.institutionId === me.institutionId),
      },
    }
  }, [data])
}

/* change records, but only ones this teacher owns */
function change(t, ids, fn) {
  update((s) => { s[LISTS[t]] = (s[LISTS[t]] ?? []).map((x) => (ids.includes(x.id) && isMine(complete(x), me) ? fn(complete(x), s) : x)) })
}
const add = (t, record) => update((s) => { s[LISTS[t]] = [record, ...(s[LISTS[t]] ?? [])] })

export function saveResource(values, existing, note = 'Edited') {
  if (existing) {
    change('r', [existing.id], (old) => ({ ...withHistory(old, { ...old, ...values }, me.name, note), updated: now() }))
    return existing.id
  }
  const record = { ...stamp(), folderId: '', subject: '', topic: '', description: '', url: '', fileId: '', name: '', size: 0, ...values }
  add('r', record)
  return record.id
}
/* a resource that course items are linked to: bring them up to date, keeping each item's title and publication */
export function syncLinks(resource) {
  update((s) => { for (const c of s.classes) for (const m of c.modules) m.items = m.items.map((i) => (i.linkId === resource.id ? { ...i, ...itemFields(resource, i.type) } : i)) })
}
export const usesOf = (classes, id) => classes.flatMap((c) => c.modules.flatMap((m) => m.items.filter((i) => i.linkId === id).map((i) => ({ cls: c, module: m, item: i }))))

export function saveQuestion(q, existing) {
  if (existing) return change('q', [existing.id], (old) => ({ ...withHistory(old, { ...old, ...q, id: old.id }, me.name, 'Edited', true), updated: now() }))
  add('q', { ...stamp(), ...q })
}

export function restoreVersion(t, x, version) {
  const { n, at, by, note, ...parts } = version
  const back = { ...x, ...snapshot(parts, t === 'q') }
  change(t, [x.id], (old) => ({ ...withHistory(old, { ...old, ...back }, me.name, `Restored version ${n}`, t === 'q'), updated: now() }))
  if (t === 'r') syncLinks({ ...x, ...back })
  toast(`Restored version ${n}`)
}

export function saveFolder(name, parentId, existing) {
  if (existing) change('f', [existing.id], (f) => ({ ...f, name }))
  else add('f', { id: uid(), institutionId: me.institutionId, owner: me.id, name, parentId })
}
/* the folder goes; what was in it moves up a level */
export async function removeFolder(folder) {
  if (!await confirm(`Delete the folder “${folder.name}”?`, 'Its resources and folders move up one level. Nothing else is deleted.', 'Delete folder')) return false
  update((s) => {
    s.folders = s.folders.filter((f) => f.id !== folder.id).map((f) => (f.parentId === folder.id ? { ...f, parentId: folder.parentId } : f))
    s.resources = s.resources.map((r) => (r.folderId === folder.id ? { ...r, folderId: folder.parentId } : r))
  })
  return true
}
export const move = (ids, folderId) => { change('r', ids, (r) => ({ ...r, folderId, updated: now() })); toast('Moved') }

export const share = (t, ids, access, sharedWith) => { change(t, ids, (x) => ({ ...x, access, sharedWith: access === 'users' ? sharedWith : [], updated: now() })); toast(access === 'private' ? 'Now private' : 'Sharing updated') }
export const archive = (t, ids) => { change(t, ids, (x) => ({ ...x, archivedAt: now() })); toast('Moved to Archived') }
export const restore = (t, ids) => { change(t, ids, (x) => ({ ...x, archivedAt: '' })); toast('Restored') }

/* permanent. Copies already placed in courses and examinations stay, and so do files they use. */
export async function destroy(t, records, classes) {
  const mine = records.filter((x) => isMine(x, me))
  if (!mine.length) return false
  const linked = t === 'r' ? mine.reduce((n, x) => n + usesOf(classes, x.id).length, 0) : 0
  const what = mine.length === 1 ? `“${mine[0].title ?? mine[0].text}”` : `${mine.length} items`
  const shared = mine.filter((x) => x.access !== 'private').length
  const body = ['This cannot be undone.', shared && `${shared === 1 ? 'It is' : `${shared} are`} shared: other educators lose access.`,
    linked && `${linked} course item${linked > 1 ? 's' : ''} linked here keep their last copy.`, t === 'q' && 'Examinations already made keep their copy.'].filter(Boolean).join(' ')
  if (!await confirm(`Delete ${what} permanently?`, body, 'Delete permanently')) return false
  const ids = mine.map((x) => x.id)
  let files = []
  update((s) => {
    const gone = (s[LISTS[t]] ?? []).filter((x) => ids.includes(x.id))
    s[LISTS[t]] = s[LISTS[t]].filter((x) => !ids.includes(x.id))
    for (const c of s.collections ?? []) c.items = c.items.filter((i) => !(i.t === t && ids.includes(i.id)))
    if (t !== 'r') return
    for (const c of s.classes) for (const m of c.modules) for (const i of m.items) if (ids.includes(i.linkId)) delete i.linkId
    const used = JSON.stringify(s)
    files = gone.flatMap((x) => [x, ...(x.versions ?? [])]).map((v) => v.fileId).filter((f) => f && !used.includes(`"${f}"`))
  })
  files.forEach((f) => deleteFile(f).catch(() => {}))
  toast('Deleted')
  return true
}

/* a private copy of something another educator shared, keeping the credit */
export function copyToMine(t, x) {
  const { t: _, versions, archivedAt, usedAt, ...rest } = x
  const copy = { ...structuredClone(rest), ...stamp(), tags: [...(x.tags ?? [])], folderId: '', copiedFrom: { id: x.id, ownerName: x.copiedFrom?.ownerName ?? x.ownerName }, ...(t === 'c' ? { title: `${x.title} (copy)` } : {}) }
  add(t, copy)
  toast(t === 'q' ? 'Copied to your questions' : t === 'c' ? 'Copied to your collections' : 'Copied to My resources')
}

export function saveCollection(values, existing) {
  if (existing) return change('c', [existing.id], (c) => ({ ...c, ...values, updated: now() }))
  const record = { ...stamp(), kind: 'collection', title: '', description: '', subject: '', topic: '', items: [], ...values }
  add('c', record)
  return record.id
}
export function addToCollection(id, items) {
  change('c', [id], (c) => ({ ...c, items: [...c.items, ...items.filter((i) => !c.items.some((h) => h.t === i.t && h.id === i.id))], updated: now() }))
  toast('Added to the collection')
}

export const markUsed = (t, ids) => update((s) => { for (const x of s[LISTS[t]] ?? []) if (ids.includes(x.id)) { x.usedAt = now(); x.uses = (x.uses ?? 0) + 1 } })

/* sample and copied resources may hold their bytes inline: store them as a file before a course needs them */
export async function withFile(r) {
  if (r.fileId || !r.data) return r
  const blob = await (await fetch(r.data)).blob()
  const stored = await saveFile(new File([blob], r.name, { type: blob.type }))
  update((s) => { for (const x of s.resources) if (x.id === r.id) x.fileId = stored.fileId })
  return { ...r, fileId: stored.fileId }
}
export async function blobOf(r) {
  if (r.fileId) return readFile(r.fileId)
  return r.data ? (await fetch(r.data)).blob() : null
}

/* adds drafts to a module; nothing is ever published from here */
export async function addToCourse(resources, classId, moduleId, moduleTitle, linked) {
  const ready = []
  for (const r of resources) ready.push(await withFile(r))
  const items = ready.map((r) => ({ ...newItem(r, itemType(r)), ...(linked ? { linkId: r.id } : {}) }))
  update((s) => {
    const cls = s.classes.find((c) => c.id === classId && c.facultyId === me.id && c.institutionId === me.institutionId)
    if (!cls) return
    let module = cls.modules.find((m) => m.id === moduleId)
    if (!module) cls.modules.push(module = { id: uid(), title: moduleTitle, unit: cls.modules.at(-1)?.unit ?? '', week: `Week ${cls.modules.length + 1}`, requires: '', published: false, taught: false, topics: [], items: [] })
    module.items.push(...items)
  })
  markUsed('r', resources.map((r) => r.id))
  toast(`Added ${items.length} draft${items.length > 1 ? 's' : ''}. Students see nothing until you publish.`)
}
/* "Save to Content Bank" from Course materials: private, and only once */
export function saveFromCourse(item, subject, topic) {
  const record = { ...fromItem(item), subject, topic }
  let added = false
  update((s) => {
    const same = (r) => isMine(complete(r), me) && !r.archivedAt && r.kind === record.kind
      && (record.fileId ? r.fileId === record.fileId : r.title === record.title && r.url === record.url && JSON.stringify(r.content) === JSON.stringify(record.content))
    if ((s.resources ?? []).some(same)) return
    added = true
    s.resources = [{ ...stamp(), folderId: '', description: '', url: '', ...record }, ...(s.resources ?? [])]
  })
  toast(added ? 'Also saved to your Content Bank' : 'It is already in your Content Bank')
}

/* ---------- uploads ---------- */
const read = (file, onProgress) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 80))
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(reader.error)
  reader.readAsArrayBuffer(file)
})
export async function fingerprint(file, onProgress = () => {}) {
  const bytes = await read(file, onProgress)
  if (!crypto.subtle) return `${file.name}:${file.size}`
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('')
}
