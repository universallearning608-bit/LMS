import { CalendarClock } from 'lucide-react'

/* The strip at the top of a page: what comes next on the left, two figures on the right. */
export default function Banner({ label, eyebrow, title, detail, action, figures }) {
  return (
    <section aria-label={label} className="flex min-h-22 flex-wrap items-center justify-between gap-x-6 gap-y-3 overflow-hidden rounded-2xl border border-night/8 bg-white p-4 sm:px-6 shadow-sm shadow-night/5">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-night text-mint"><CalendarClock size={18} /></span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-night/55">{eyebrow}</p>
          <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
          <p className="text-xs text-night/55">{detail}</p>
        </div>
        {action}
      </div>
      <dl className="flex gap-2 max-sm:w-full">
        {figures.map(([name, value]) => (
          <div key={name} className="flex min-w-0 flex-1 flex-col-reverse rounded-xl bg-night/4 px-3 py-2 sm:w-36 sm:flex-none">
            <dd className="truncate font-display text-lg leading-tight font-bold tabular-nums">{value}</dd>
            <dt className="text-[11px] text-night/55">{name}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}
