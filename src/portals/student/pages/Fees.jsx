import { useState } from 'react'
import { Button, Card, Heading } from '../components/ui'
import { fees } from '../data'

const rupees = (n) => `₹${n.toLocaleString('en-IN')}`

export default function Fees() {
  const [note, setNote] = useState('')
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-[28px] bg-night p-6 text-ink">
        <div>
          <p className="text-sm text-ink/60">{fees.due.title}, due {fees.due.by}</p>
          <p className="mt-1 font-display text-4xl font-semibold tracking-tight">{rupees(fees.due.amount)}</p>
        </div>
        <Button variant="mint" onClick={() => setNote('Online payment is not connected in this demo. No money is taken.')}>Pay now</Button>
        <p role="status" className="w-full text-sm text-ink/65 empty:hidden">{note}</p>
      </section>
      <Card>
        <Heading>Paid</Heading>
        <ul className="divide-y divide-night/8">
          {fees.paid.map(([title, amount, date]) => (
            <li key={title} className="flex justify-between gap-3 py-3.5 text-sm">
              <span><span className="block font-semibold">{title}</span><span className="text-night/55">Paid {date}</span></span>
              <span className="tabular-nums">{rupees(amount)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
