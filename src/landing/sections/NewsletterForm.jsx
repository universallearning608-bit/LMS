import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { site } from '../site'

const endpoint = import.meta.env.VITE_NEWSLETTER_ENDPOINT
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())

export default function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState('idle') // idle | sending | sent | drafted | failed

  const valid = isEmail(email)
  const error = touched && email && !valid

  async function submit(event) {
    event.preventDefault()
    if (!valid) return
    if (!endpoint) {
      window.location.href = `mailto:${site.contact.email}?subject=${encodeURIComponent('Newsletter signup')}&body=${encodeURIComponent(`Please add ${email.trim()} to the newsletter.`)}`
      setStatus('drafted')
      return
    }
    setStatus('sending')
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) })
      setStatus(res.ok ? 'sent' : 'failed')
      if (res.ok) setEmail('')
    } catch {
      setStatus('failed')
    }
  }

  const message = error
    ? 'Enter an email like name@school.edu.'
    : {
        sent: 'You are on the list.',
        drafted: 'Send the draft in your email app to finish.',
        failed: 'That did not go through. Please try again.',
      }[status]

  return (
    <form onSubmit={submit} noValidate className="mt-7 max-w-sm">
      <div className={`flex items-center rounded-full border bg-ink/4 p-1.5 pl-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] focus-within:border-mint ${error ? 'border-danger' : 'border-ink/15'}`}>
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <input
          id="newsletter-email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setStatus('idle') }}
          onBlur={() => setTouched(true)}
          aria-invalid={Boolean(error)}
          aria-describedby="newsletter-message"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-ink/45"
        />
        <button
          type="submit"
          aria-label="Subscribe"
          disabled={!valid || status === 'sending'}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-night transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-mint disabled:bg-transparent disabled:text-ink/50"
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
      <p id="newsletter-message" role="status" className={`mt-2 min-h-5 px-5 text-sm ${error || status === 'failed' ? 'text-danger' : 'text-mint'}`}>{message}</p>
    </form>
  )
}
