import { Check, Download, Landmark, CreditCard, ShieldCheck, Smartphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ring } from '../components/ui'
import { fees, student } from '../data'
import { tenant } from '../../teacher/services/tenant'

const rupees = (n) => `₹${n.toLocaleString('en-IN')}`
const methods = [
  { key: 'upi', name: 'UPI', note: 'Any UPI app or QR code', icon: Smartphone },
  { key: 'card', name: 'Debit or credit card', note: 'Card details go to the gateway only', icon: CreditCard },
  { key: 'bank', name: 'Net banking', note: 'Sign in on your bank’s page', icon: Landmark },
]

/* one of the three stages of paying; the number turns into a tick once it is done */
function Step({ n, title, done, dark, className = '', children }) {
  return (
    <section aria-label={title} className={`flex min-w-0 flex-col rounded-3xl p-4 ${dark ? 'relative isolate overflow-hidden bg-night text-ink' : 'border border-night/8 bg-white'} ${className}`}>
      {dark && <div aria-hidden className="absolute -top-28 -right-20 -z-10 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.3),transparent)]" />}
      <h2 className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight">
        <span aria-hidden className={`grid size-7 place-items-center rounded-full text-xs ${done ? 'bg-mint text-night' : dark ? 'bg-white/12' : 'bg-night text-ink'}`}>
          {done ? <Check size={14} strokeWidth={3} /> : n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

/* plain text copy of a payment, clearly marked as a sample */
function download([title, amount, date]) {
  const text = `SAMPLE RECEIPT (demo, not proof of payment)\n${tenant.name}\n${student.name}, ${student.register}\n${title}\n${rupees(amount)}\nDate: ${date}\n`
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  link.download = `${title.replaceAll(' ', '-')}-sample-receipt.txt`
  link.click()
  URL.revokeObjectURL(link.href)
}

export default function Fees() {
  const [method, setMethod] = useState('')
  const [stage, setStage] = useState('choose') // choose, checking, paid
  const { title, amount, by, left, lines } = fees.due
  const paid = stage === 'paid'
  const history = paid ? [[title, amount, '29 December', 'Demo'], ...fees.paid] : fees.paid
  const total = history.reduce((sum, [, value]) => sum + value, 0)
  const chosen = methods.find((m) => m.key === method)

  /* stands in for waiting on the payment gateway to confirm */
  useEffect(() => {
    if (stage !== 'checking') return
    const timer = setTimeout(() => setStage('paid'), 1400)
    return () => clearTimeout(timer)
  }, [stage])

  return (
    <div className="mx-auto max-w-6xl space-y-3">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>{paid ? 'Nothing left to pay' : <>One fee to pay by <strong className="font-semibold text-night">{by}</strong></>}</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Step n={1} title="Check your bill" done>
          <p className="mt-3 text-sm font-semibold">{title}</p>
          <p className="text-xs text-night/55">{student.name}, {student.register}</p>
          <dl className="mt-3 flex-1 border-t border-dashed border-night/20">
            {lines.map(([name, detail, value]) => (
              <div key={name} className="flex justify-between gap-3 border-b border-dashed border-night/20 py-2">
                <dt className="text-sm">{name}<span className="block text-xs text-night/55">{detail}</span></dt>
                <dd className="text-sm font-semibold tabular-nums">{rupees(value)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex items-baseline justify-between gap-3">
            <span className="text-sm text-night/55">Total</span>
            <span className="font-display text-3xl font-bold tracking-tight tabular-nums">{rupees(amount)}</span>
          </p>
        </Step>

        <Step n={2} title="Choose how to pay" done={!!method}>
          <fieldset disabled={stage !== 'choose'} className="mt-3 flex flex-1 flex-col gap-2 disabled:opacity-50">
            <legend className="sr-only">Payment method</legend>
            {methods.map(({ key, name, note, icon: Icon }) => (
              <label key={key} className="flex flex-1 cursor-pointer items-center gap-3 rounded-2xl border border-night/10 px-3.5 py-2 transition-colors hover:border-night/30 has-checked:border-night has-checked:bg-[color-mix(in_srgb,var(--color-mint)_22%,white)] has-focus-visible:outline-2 has-focus-visible:outline-night">
                <Icon size={20} aria-hidden className="shrink-0" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{name}</span><span className="block text-xs text-night/55">{note}</span></span>
                <input type="radio" name="method" value={key} checked={method === key} onChange={() => setMethod(key)} className="size-4 shrink-0 accent-night" />
              </label>
            ))}
          </fieldset>
        </Step>

        <Step n={3} title={paid ? 'Paid' : 'Pay'} done={paid} dark>
          <div className="flex flex-1 flex-col justify-center py-3" role="status">
            {paid ? (
              <>
                <p className="font-display text-3xl font-bold tracking-tight">{rupees(amount)}</p>
                <p className="mt-1 text-sm text-ink/70">Demo payment complete. No money was taken.</p>
                <p className="mt-3 text-xs text-ink/55">{chosen.name}, 29 December</p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-mint">{left}</p>
                <p className="mt-1 font-display text-4xl font-bold tracking-tight tabular-nums">{rupees(amount)}</p>
                <p className="mt-1 text-sm text-ink/65">{stage === 'checking' ? 'Waiting for confirmation. Keep this page open.' : chosen ? `Paying by ${chosen.name}` : 'Choose a payment method to continue'}</p>
              </>
            )}
          </div>
          {paid ? (
            <Button variant="mint" className="w-full" onClick={() => download(history[0])}><Download size={16} aria-hidden />Download receipt</Button>
          ) : (
            <Button variant="mint" className="w-full" disabled={!method || stage === 'checking'} onClick={() => setStage('checking')}>
              {stage === 'checking' ? 'Confirming' : `Pay ${rupees(amount)}`}
            </Button>
          )}
          <p className="mt-3 flex items-start gap-2 text-xs text-ink/55"><ShieldCheck size={15} aria-hidden className="shrink-0" />Demo only. No payment gateway is connected yet.</p>
        </Step>
      </div>

      <section aria-label="Payment history" className="rounded-3xl border border-night/8 bg-white p-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-bold tracking-tight">Payment history</h2>
          <p className="text-sm text-night/55"><strong className="font-semibold text-night tabular-nums">{rupees(total)}</strong> paid in {history.length} payments</p>
        </div>
        <ul className={`grid gap-2 sm:grid-cols-2 ${paid ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
          {history.map((entry) => {
            const [name, value, date, demo] = entry
            return (
              <li key={name} className="flex items-center gap-3 rounded-2xl bg-night/4 py-2 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg leading-tight font-bold tabular-nums">{rupees(value)}</p>
                  <p className="truncate text-xs font-medium">{name}</p>
                  <p className="text-xs text-night/55">{demo ? 'Demo payment' : 'Paid'} {date}</p>
                </div>
                <button type="button" onClick={() => download(entry)} aria-label={`Download receipt for ${name}`} className={`grid size-10 shrink-0 place-items-center rounded-full bg-white hover:bg-night hover:text-ink ${ring}`}><Download size={16} aria-hidden /></button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
