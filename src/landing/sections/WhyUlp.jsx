import { Layers, Network, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import SectionHeading from './SectionHeading'

const branches = [
  { id: 'north', name: 'North campus', units: ['Science', 'Commerce'] },
  { id: 'city', name: 'City campus', units: ['Arts', 'Computing'] },
  { id: 'south', name: 'South campus', units: ['Primary', 'Secondary'] },
]

const reasons = [
  { Icon: Layers, title: 'Scales with you', text: 'Start with one department and add branches and regions to the same structure as you grow.' },
  { Icon: SlidersHorizontal, title: 'Fits your institution', text: 'Your hierarchy, your staff assignments and your approval steps, set by your administrators.' },
  { Icon: ShieldCheck, title: 'Secure by design', text: 'Role-based access, multi-factor sign-in for admins, single-use class links and an audit log nobody can edit.' },
  { Icon: Network, title: 'Managed centrally', text: 'Courses, people, payments and reports are governed from one admin portal.' },
]

function ScopeMap() {
  const [scope, setScope] = useState('all')
  const inScope = (id) => scope === 'all' || scope === id
  const node = 'w-full rounded-2xl border px-3 py-3 text-center text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
  const on = 'border-primary bg-primary text-bg'
  const off = 'border-primary/20 text-ink/65 hover:border-primary/60'
  const selected = branches.find((b) => b.id === scope)

  return (
    <div className="rounded-[20px] bg-primary/5 p-4 sm:p-10">
      <div className="mx-auto max-w-xs">
        <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')} className={`${node} ${scope === 'all' ? on : off}`}>
          Whole institution
        </button>
      </div>
      <div aria-hidden className="mx-auto h-6 w-px bg-primary/30" />
      <div aria-hidden className="mx-[16.66%] h-px bg-primary/30" />
      <ul className="grid grid-cols-3 gap-2 sm:gap-6">
        {branches.map((branch) => (
          <li key={branch.id} className="flex flex-col items-center">
            <span aria-hidden className="h-5 w-px bg-primary/30" />
            <button type="button" aria-pressed={scope === branch.id} onClick={() => setScope(branch.id)} className={`${node} ${inScope(branch.id) ? on : off}`}>
              {branch.name}
            </button>
            {branch.units.map((unit) => (
              <span key={unit} className="flex w-full flex-col items-center">
                <span aria-hidden className="h-3 w-px bg-primary/30" />
                <span className={`w-full rounded-xl py-2 text-center text-xs font-medium transition-colors duration-200 sm:text-sm ${inScope(branch.id) ? 'bg-rotation-1 text-night' : 'bg-bg text-ink/45'}`}>
                  {unit}
                </span>
              </span>
            ))}
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-7 text-center text-sm text-ink/70">
        {selected ? `The head of ${selected.name} sees ${selected.units.join(' and ')}, and nothing from other campuses.` : 'A central administrator sees every campus. Select one to see what its head can access.'}
      </p>
    </div>
  )
}

export default function WhyUlp() {
  return (
    <section id="why" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 lg:py-28">
      <SectionHeading title="One system for the institution, clear limits for each person.">
        Central control does not have to mean everyone sees everything.
      </SectionHeading>
      <div className="mt-12"><ScopeMap /></div>
      <ul className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {reasons.map(({ Icon, title, text }) => (
          <li key={title} className="border-t-2 border-primary pt-5">
            <Icon className="text-primary" size={24} strokeWidth={1.75} aria-hidden />
            <h3 className="mt-4 font-display text-xl font-normal">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
