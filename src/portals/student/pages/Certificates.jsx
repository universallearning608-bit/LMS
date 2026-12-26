import { Printer } from 'lucide-react'
import { useState } from 'react'
import { Button, Drawer } from '../components/ui'
import { certificates, student } from '../data'

export default function Certificates() {
  const [open, setOpen] = useState(null)
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {certificates.map((c) => (
        <article key={c.id} className="rounded-[28px] border border-night/6 bg-white p-1.5">
          <Sheet certificate={c} />
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <p className="text-sm text-night/60">{c.date}</p>
            <Button onClick={() => setOpen(c)}>View</Button>
          </div>
        </article>
      ))}
      {open && (
        <Drawer title={open.title} onClose={() => setOpen(null)}>
          <Sheet certificate={open} />
          <Button className="mt-4 w-full" onClick={() => window.print()}><Printer size={16} aria-hidden /> Print</Button>
        </Drawer>
      )}
    </div>
  )
}

function Sheet({ certificate }) {
  return (
    <div className="rounded-[22px] bg-mint/25 p-3">
      <div className="rounded-2xl border border-night/25 bg-white px-4 py-7 text-center">
        <p className="text-xs text-night/55">Sample certificate of completion</p>
        <p className="mt-3 font-display text-2xl font-semibold tracking-tight">{student.name}</p>
        <p className="mt-1 text-sm">{certificate.title}</p>
        <p className="mt-4 text-xs text-night/45 tabular-nums">{certificate.id}</p>
      </div>
    </div>
  )
}
