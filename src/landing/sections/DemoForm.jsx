import { useState } from 'react'
import Button from '../../components/ui/Button'
import ConfirmationCard from '../../components/ui/ConfirmationCard'
import FilterPill from '../../components/ui/FilterPill'
import { site } from '../site'

const endpoint = import.meta.env.VITE_DEMO_ENDPOINT
const empty = { name: '', email: '', institution: '', type: '' }

const validate = (v) => ({
  name: v.name.trim().length < 2 ? 'Enter your name.' : '',
  email: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim()) ? 'Enter an email like name@school.edu.' : '',
  institution: v.institution.trim().length < 2 ? 'Enter your institution’s name.' : '',
  type: !v.type ? 'Choose a type.' : '',
})

const fields = [
  { key: 'name', label: 'Your name', autoComplete: 'name' },
  { key: 'email', label: 'Work email', type: 'email', autoComplete: 'email' },
  { key: 'institution', label: 'Institution', autoComplete: 'organization' },
]

export default function DemoForm() {
  const [values, setValues] = useState(empty)
  const [touched, setTouched] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | sent | drafted | failed

  const errors = validate(values)
  const valid = Object.values(errors).every((e) => !e)
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }))

  async function submit(event) {
    event.preventDefault()
    if (!valid) return
    if (!endpoint) {
      const body = `Name: ${values.name}\nEmail: ${values.email}\nInstitution: ${values.institution}\nType: ${values.type}`
      window.location.href = `mailto:${site.contact.email}?subject=${encodeURIComponent('Demo request')}&body=${encodeURIComponent(body)}`
      setStatus('drafted')
      return
    }
    setStatus('sending')
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      setStatus(res.ok ? 'sent' : 'failed')
    } catch {
      setStatus('failed')
    }
  }

  if (status === 'sent')
    return <ConfirmationCard state="success" title="Demo requested" actionLabel="Send another request" onAction={() => { setValues(empty); setTouched({}); setStatus('idle') }}>We received your details and will write to {values.email}.</ConfirmationCard>
  if (status === 'drafted')
    return <ConfirmationCard state="pending" title="Send the email to finish" actionLabel="Back to the form" onAction={() => setStatus('idle')}>We opened a draft in your email app. If nothing opened, write to {site.contact.email}.</ConfirmationCard>
  if (status === 'failed')
    return <ConfirmationCard state="failure" title="Request not sent" actionLabel="Try again" onAction={() => setStatus('idle')}>Check your connection and try again, or write to {site.contact.email}.</ConfirmationCard>

  return (
    <form onSubmit={submit} noValidate>
      {fields.map(({ key, label, ...input }) => {
        const error = touched[key] && errors[key]
        return (
          <div key={key} className="mb-4">
            <label htmlFor={key} className="mb-1.5 block text-sm font-semibold">{label}</label>
            <input
              id={key}
              name={key}
              {...input}
              value={values[key]}
              onChange={(e) => set(key, e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, [key]: true }))}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${key}-error` : undefined}
              className={`w-full rounded-2xl border bg-bg px-4 py-3 outline-none focus:ring-2 focus:ring-primary ${error ? 'border-danger' : 'border-primary/20'}`}
            />
            {error && <p id={`${key}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
          </div>
        )
      })}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Institution type</legend>
        <div className="flex flex-wrap gap-2">
          {['School', 'College', 'University'].map((type) => (
            <FilterPill key={type} active={values.type === type} onClick={() => set('type', type)}>{type}</FilterPill>
          ))}
        </div>
      </fieldset>
      <Button type="submit" className="mt-6 w-full" disabled={!valid || status === 'sending'}>
        {status === 'sending' ? 'Sending request…' : 'Request a demo'}
      </Button>
    </form>
  )
}
