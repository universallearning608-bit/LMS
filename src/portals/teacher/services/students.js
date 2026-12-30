/* Student accounts and their place in classes. Only Student management changes these.
   data.accounts holds what the class rosters cannot: a suspended or inactive flag, and students
   who are on file but not yet in any class. */
import { active } from '../lib/grades'
import { classTitle } from '../lib/classes'
import { seatsLeft } from '../lib/enrolment'
import { accountKey, directory } from './directory'
import { toast } from './notify'
import { uid, update, updateClass } from './teacherApi'

export const ACCOUNT = { active: ['Active', 'good'], pending: ['Pending', 'warn'], suspended: ['Suspended', 'bad'], inactive: ['Inactive', 'plain'] }
export const heldStatus = (data, row) => data.accounts?.[accountKey(row)]?.status

export function accountsOf(data) {
  const all = directory(data.classes)
  for (const [key, { person }] of Object.entries(data.accounts ?? {})) if (person && !all.has(key)) all.set(key, { ...person, classes: [] })
  return all
}

/* Suspended and inactive are set by the teacher. Pending means no invitation has reached them yet. */
export function accountStatus(data, account) {
  const held = heldStatus(data, account)
  if (held) return held
  const current = account.classes.filter((x) => x.record.status === 'active')
  const invites = current.length ? current.map((x) => x.record.invite?.status) : account.classes.length ? ['Sent'] : [account.invite?.status]
  return invites.includes('Sent') ? 'active' : 'pending'
}

/* students kept on file without a class */
export function fileStudents(rows) {
  update((d) => {
    d.accounts ??= {}
    for (const row of rows) {
      const k = accountKey(row)
      d.accounts[k] = { ...d.accounts[k], person: { phone: '', ...row, id: uid(), invite: { status: 'Not sent', at: '' } } }
    }
  })
}

/* A suspended or inactive account leaves every current roster; `held` remembers which to give back.
   Archived classes are history and are not touched. Returns the classes that were full on the way back. */
export function setAccountStatus(account, status) {
  const full = []
  update((d) => {
    d.accounts ??= {}
    const k = accountKey(account)
    const entry = { ...d.accounts[k] }
    if (status === 'active') delete entry.status
    else entry.status = status
    d.accounts[k] = entry
    const word = status === 'active' ? 'Restored the account of' : status === 'suspended' ? 'Suspended' : 'Deactivated'
    for (const c of d.classes) {
      if (c.status === 'archived') continue
      for (const s of c.students) {
        if (accountKey(s) !== k) continue
        if (status !== 'active' && s.status === 'active') Object.assign(s, { status: 'inactive', held: true })
        else if (status === 'active' && s.held) {
          if (seatsLeft(c) < 1) { full.push(c); continue }
          s.status = 'active'
          delete s.held
        } else continue
        c.log.unshift({ at: new Date().toISOString(), text: `${word} ${s.name}` })
      }
    }
  })
  return full
}

/* one account: a changed detail shows in every class they take */
export function saveProfile(account, values) {
  update((d) => {
    for (const c of d.classes) for (const s of c.students) if (accountKey(s) === accountKey(account)) Object.assign(s, values)
    const old = accountKey(account)
    const entry = d.accounts?.[old]
    if (!entry) return
    delete d.accounts[old]
    d.accounts[accountKey({ ...account, ...values })] = entry.person ? { ...entry, person: { ...entry.person, ...values } } : entry
  })
}

/* used when an archived class comes back: an account suspended meanwhile stays off its roster */
export function holdSuspended(data, cls) {
  for (const s of active(cls)) if (heldStatus(data, s)) Object.assign(s, { status: 'inactive', held: true })
}

const reg = (s) => s.register.trim().toLowerCase()
/* the same person keeps one id across classes, so messages and records line up */
const idFor = (classes, register) => classes.flatMap((c) => c.students).find((s) => reg(s) === register.trim().toLowerCase())?.id

/* Puts rows on a class roster and returns their ids, or nothing when they do not fit or are not allowed. */
export function enrol(data, cls, rows, note) {
  const accounts = accountsOf(data)
  const allowed = rows.filter((r) => !heldStatus(data, r))
  if (allowed.length < rows.length) toast(`${rows.length - allowed.length} left out: the account is suspended or inactive.`, 'bad')
  const here = new Set(active(cls).map(reg))
  if (allowed.filter((r) => !here.has(reg(r))).length > seatsLeft(cls)) {
    toast(`${classTitle(cls)} has ${Math.max(0, seatsLeft(cls))} free seats. Raise the capacity in Class management first.`, 'bad')
    return []
  }
  const ids = []
  if (!allowed.length) return ids
  updateClass(cls.id, (c) => {
    for (const r of allowed) {
      /* an existing account is enrolled as it is; its details are not overwritten by the file */
      const known = accounts.get(accountKey(r))
      const filled = known
        ? { name: known.name, register: known.register, email: known.email, department: known.department, programme: known.programme, semester: known.semester, phone: known.phone, regId: known.regId }
        : { ...r, department: r.department || c.department, programme: r.programme || c.programme, semester: r.semester || c.semester }
      const old = c.students.find((s) => reg(s) === reg(r))
      if (old) { Object.assign(old, known ? {} : filled, { status: 'active' }); delete old.held; ids.push(old.id) }
      else { const id = idFor(data.classes, r.register) ?? known?.id ?? uid(); ids.push(id); c.students.push({ phone: '', ...filled, id, status: 'active', invite: known?.invite ?? { status: 'Not sent', at: '' } }) }
    }
  }, note)
  return ids
}

export function decideRequest(data, cls, request, yes) {
  if (yes) {
    const { id, at, status, ...who } = request
    if (!enrol(data, cls, [who], `Approved ${request.name}`).length) return
  }
  updateClass(cls.id, (c) => { c.requests.find((x) => x.id === request.id).status = yes ? 'approved' : 'declined' }, yes ? undefined : `Declined ${request.name}`)
}
