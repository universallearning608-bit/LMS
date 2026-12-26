import { useState } from 'react'
import { Button, Card, Heading } from '../components/ui'
import { student } from '../data'

export default function Profile() {
  const [form, setForm] = useState({ current: '', next: '', again: '' })
  const [note, setNote] = useState('')
  const short = form.next && form.next.length < 8
  const differs = form.again && form.again !== form.next
  const valid = form.current && form.next.length >= 8 && form.again === form.next

  const submit = (event) => {
    event.preventDefault()
    if (!valid) return
    setForm({ current: '', next: '', again: '' })
    setNote('This is a demo, so your password was not changed.')
  }
  const rows = [['Register number', student.register], ['Programme', student.programme], ['Class', `${student.semester}, ${student.section}`], ['College email', student.email], ['Phone', student.phone], ['Faculty advisor', student.advisor]]

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Card>
        <Heading>{student.name}</Heading>
        <dl className="divide-y divide-night/8">
          {rows.map(([term, value]) => (
            <div key={term} className="flex flex-wrap justify-between gap-x-4 py-3 text-sm"><dt className="text-night/55">{term}</dt><dd className="font-medium break-all">{value}</dd></div>
          ))}
        </dl>
      </Card>
      <Card>
        <Heading>Change password</Heading>
        <form onSubmit={submit} className="space-y-3">
          {[['current', 'Current password', ''], ['next', 'New password', short && 'Use at least 8 characters.'], ['again', 'Repeat new password', differs && 'The two passwords do not match.']].map(([key, label, error]) => (
            <label key={key} className="block text-sm">
              {label}
              <input type="password" autoComplete={key === 'current' ? 'current-password' : 'new-password'} value={form[key]} onChange={(e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setNote('') }} className="mt-1 h-11 w-full rounded-full border border-night/12 px-4 text-base outline-none focus:border-night" />
              {error && <span className="mt-1 block text-danger">{error}</span>}
            </label>
          ))}
          <Button type="submit" disabled={!valid}>Change password</Button>
          <p role="status" className="text-sm text-night/60">{note}</p>
        </form>
      </Card>
    </div>
  )
}
