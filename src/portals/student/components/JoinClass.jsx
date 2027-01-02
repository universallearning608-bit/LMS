/* Join a class with the code a teacher shared. Some classes wait for the teacher's approval. */
import { useEffect, useState } from 'react'
import { online, refreshClasses } from '../../../server/classes'
import { call } from '../../../server/client'
import { classTitle } from '../../teacher/lib/classes'
import { seatsLeft } from '../../teacher/lib/enrolment'
import { uid, updateClass, useData } from '../../teacher/services/teacherApi'
import { student } from '../data'
import { Button, Drawer } from './ui'

const reg = (s) => s.register.trim().toLowerCase()
const me = student.register.toLowerCase()
const LENGTH = 6

/* The class a code opens: undefined while looking, null when there is none. Both versions give the same fields. */
function useServerClass(code) {
  const [answer, setAnswer] = useState({ code: '' })
  useEffect(() => {
    if (!online() || code.length !== LENGTH) return
    let current = true
    call('lms_find_class', { join_code: code }).then((found) => current && setAnswer({ code, found }), (e) => current && setAnswer({ code, found: null, error: e.message }))
    return () => { current = false }
  }, [code])
  return answer.code === code ? answer : {}
}
function demoClass(classes, accounts, code) {
  const cls = classes.find((c) => c.status === 'published' && c.selfEnrol && c.joinCode === code)
  if (!cls) return null
  const enrolled = cls.students.some((s) => s.status === 'active' && reg(s) === me)
  const waiting = cls.requests?.some((r) => reg(r) === me && r.status === 'pending')
  const blocked = accounts?.[me]?.status ? 'Your account is not active. Ask your teacher to restore it.' : enrolled ? 'You are already in this class.' : waiting ? 'Your request is waiting for the teacher.' : seatsLeft(cls) < 1 ? 'This class is full.' : ''
  return { ...cls, seats: Math.max(0, seatsLeft(cls)), blocked }
}

function joinDemo(cls, classes) {
  const who = { name: student.name, register: student.register, email: student.email }
  updateClass(cls.id, (c) => {
    if (c.approval) {
      c.requests = [...(c.requests ?? []).filter((r) => reg(r) !== me), { ...who, id: uid(), at: new Date().toISOString(), status: 'pending' }]
    } else {
      const old = c.students.find((s) => reg(s) === me)
      if (old) old.status = 'active'
      else c.students.push({ ...who, id: classes.flatMap((x) => x.students).find((s) => reg(s) === me)?.id ?? uid(), phone: '', department: c.department, programme: c.programme, semester: c.semester, status: 'active', invite: { status: 'Sent', at: '' } })
    }
  })
}

export default function JoinClass({ onClose }) {
  const { classes, accounts } = useData()
  const [typed, setTyped] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const code = typed.trim().toUpperCase()
  const answer = useServerClass(code)
  const cls = online() ? answer.found : demoClass(classes, accounts, code)
  const looking = code.length === LENGTH && cls === undefined
  const blocked = cls?.blocked
  const needs = cls?.prerequisites ?? []

  const join = async (e) => {
    e.preventDefault()
    if (busy || !cls || blocked || (needs.length && !agreed)) return
    let asked = cls.approval
    if (online()) {
      setBusy(true)
      setFailed('')
      try {
        const result = await call('lms_join_class', { join_code: code, agreed })
        if (!result) throw new Error('This code no longer works. Ask your teacher for the new one.')
        asked = result === 'requested'
      } catch (error) {
        setFailed(error.message)
        setBusy(false)
        return
      }
      await refreshClasses().catch(() => {}) // joined all the same; the class shows on the next visit
    } else joinDemo(cls, classes)
    setDone(asked ? `Request sent. ${classTitle(cls)} appears here once your teacher approves it.` : `You have joined ${classTitle(cls)}.`)
  }

  return (
    <Drawer title="Join a class" onClose={onClose}>
      {done ? <p role="status" className="text-sm">{done}</p> : (
        <form onSubmit={join} className="space-y-3 text-sm">
          <label className="block font-medium">Class code
            <input value={typed} onChange={(e) => { setTyped(e.target.value); setAgreed(false); setFailed('') }} maxLength={12} autoComplete="off" placeholder="6 characters" className="mt-1.5 h-11 w-full rounded-2xl border border-night/12 px-4 font-mono uppercase" />
          </label>
          {looking && <p role="status" className="text-night/55">Looking for the class…</p>}
          {code.length >= LENGTH && !looking && !cls && <p role="alert" className="font-medium text-[#a4452b]">{answer.error ?? 'No open class has this code.'}</p>}
          {cls && (
            <div className="rounded-2xl bg-night/4 p-3">
              <p className="font-semibold">{classTitle(cls)}</p>
              <p className="text-night/55">{cls.code}, {cls.academicYear}, semester {cls.semester}. {cls.seats} seats left.</p>
              {cls.approval && <p className="mt-1">Your teacher approves each request.</p>}
            </div>
          )}
          {blocked && <p className="font-medium">{blocked}</p>}
          {cls && !blocked && needs.length > 0 && (
            <div>
              <p className="font-medium">Prerequisites</p>
              <ul className="list-disc pl-5">{needs.map((p) => <li key={p}>{p}</li>)}</ul>
              <label className="mt-2 flex items-center gap-3"><input type="checkbox" className="size-4 accent-night" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />I meet these prerequisites</label>
            </div>
          )}
          {failed && <p role="alert" className="font-medium text-[#a4452b]">{failed}</p>}
          <Button type="submit" className="w-full" disabled={busy || !cls || Boolean(blocked) || (needs.length > 0 && !agreed)}>{busy ? 'Joining…' : cls?.approval ? 'Send request' : 'Join class'}</Button>
        </form>
      )}
    </Drawer>
  )
}
