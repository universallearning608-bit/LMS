/* A dummy home page: a few figures and one list. Replace with real data from each portal's service. */
export default function Overview({ stats, listTitle, rows }) {
  return (
    <>
      <p className="text-sm text-ink/55">All names and figures on this page are samples.</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl border border-white/10 bg-night p-5">
            <dt className="text-sm text-ink/55">{label}</dt>
            <dd className="font-display text-3xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section className="mt-3 rounded-2xl border border-white/10 bg-night p-5">
        <h2 className="font-semibold">{listTitle}</h2>
        <ul className="mt-2">
          {rows.map(([name, detail, state]) => (
            <li key={name} className="flex items-center justify-between gap-4 border-t border-white/8 py-3">
              <span className="min-w-0">
                <span className="block text-sm">{name}</span>
                <span className="block text-xs text-ink/50">{detail}</span>
              </span>
              <span className="shrink-0 text-xs font-medium text-mint">{state}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
