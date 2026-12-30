/* Join a class with the code a teacher shared. Some classes wait for the teacher's approval. */
import { useState } from 'react'
import { classTitle } from '../../teacher/lib/classes'
import { seatsLeft } from '../../teacher/lib/enrolment'
import { uid, updateClass, useData } from '../../teacher/services/teacherApi'
import { student } from '../data'
import { Button, Drawer } from './ui'

const reg = (s) => s.register.trim().toLowerCase()
const me = student.register.toLowerCase()

export default function JoinClass({ onClose }) {
  const { classes, accounts } = useData()
  const [code, setCode] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [done, setDone] = useState('')
  const cls = classes.find((c) => c.status === 'published' && c.selfEnrol && c.joinCode === code.trim().toUpperCase())
  const enrolled = cls?.students.some((s) => s.status === 'active' && reg(s) === me)
  const waiting = cls?.requests?.some((r) => reg(r) === me && r.status === 'pending')
  const blocked = !cls ? '' : accounts?.[me]?.status ? 'Your account is not active. Ask your teacher to restore it.' : enrolled ? 'You are already in this class.' : waiting ? 'Your request is waiting for the teacher.' : seatsLeft(cls) < 1 ? 'This class is full.' : ''
  const needs = cls?.prerequisites ?? []

  const join = (e) => {
    e.preventDefault()
    if (!cls || blocked || (needs.length && !agreed)) return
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
    setDone(cls.approval ? `Request sent. ${classTitle(cls)} appears here once your teacher approves it.` : `You have joined ${classTitle(cls)}.`)
  }

  return (
    <Drawer title="Join a class" onClose={onClose}>
      {done ? <p role="status" className="text-sm">{done}</p> : (
        <form onSubmit={join} className="space-y-3 text-sm">
          <label className="block font-medium">Class code
            <input value={code} onChange={(e) => { setCode(e.target.value); setAgreed(false) }} maxLength={12} placeholder="6 characters" className="mt-1.5 h-11 w-full rounded-2xl border border-night/12 px-4 font-mono uppercase" />
          </label>
          {code.trim().length >= 6 && !cls && <p className="font-medium text-[#a4452b]">No open class has this code.</p>}
          {cls && (
            <div className="rounded-2xl bg-night/4 p-3">
              <p className="font-semibold">{classTitle(cls)}</p>
              <p className="text-night/55">{cls.code}, {cls.academicYear}, semester {cls.semester}. {Math.max(0, seatsLeft(cls))} seats left.</p>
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
          <Button type="submit" className="w-full" disabled={!cls || Boolean(blocked) || (needs.length > 0 && !agreed)}>{cls?.approval ? 'Send request' : 'Join class'}</Button>
        </form>
      )}
    </Drawer>
  )
}
