/* The dark strip at the top of a page: what comes next on the left, two figures on the right. */
export default function Banner({ label, eyebrow, title, detail, action, figures }) {
  return (
    <section aria-label={label} className="relative isolate flex min-h-22 flex-wrap items-center justify-between gap-x-6 gap-y-3 overflow-hidden rounded-3xl bg-night px-5 py-3 text-ink">
      <div aria-hidden className="absolute -top-32 -left-10 -z-10 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.3),transparent)]" />
      <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-mint">{eyebrow}</p>
          <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
          <p className="text-xs text-ink/65">{detail}</p>
        </div>
        {action}
      </div>
      <dl className="flex gap-2 max-sm:w-full">
        {figures.map(([name, value]) => (
          <div key={name} className="flex min-w-0 flex-1 flex-col-reverse rounded-2xl bg-white/8 px-3 py-2 sm:w-36 sm:flex-none">
            <dd className="truncate font-display text-lg leading-tight font-bold tabular-nums">{value}</dd>
            <dt className="text-[11px] text-ink/55">{name}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}
