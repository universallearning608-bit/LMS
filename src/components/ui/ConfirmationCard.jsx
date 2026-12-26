import { m } from 'framer-motion'
import { Check, Clock, X } from 'lucide-react'
import Button from './Button'

const states = {
  success: { Icon: Check, tint: 'bg-success/15 text-success' },
  pending: { Icon: Clock, tint: 'bg-warning/20 text-ink' },
  failure: { Icon: X, tint: 'bg-danger/15 text-danger' },
}

export default function ConfirmationCard({ state, title, children, actionLabel, onAction }) {
  const { Icon, tint } = states[state]
  return (
    <div role="status" className="flex flex-col items-center py-10 text-center">
      <m.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3 }} className={`grid size-16 place-items-center rounded-full ${tint}`}>
        <Icon size={28} aria-hidden />
      </m.span>
      <h3 className="mt-6 font-display text-2xl font-normal">{title}</h3>
      <p className="mt-2 max-w-sm text-ink/70">{children}</p>
      <Button variant="secondary" className="mt-7" onClick={onAction}>{actionLabel}</Button>
    </div>
  )
}
