import { Download } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Heading } from '../components/ui'
import { courses, results, sgpa, student } from '../data'

const name = (id) => courses.find((c) => c.id === id).name

export default function Results() {
  const [asked, setAsked] = useState([])

  const download = () => {
    const rows = [['Subject', 'Internal marks', 'Out of', 'Grade'], ...results.map((r) => [name(r.course), r.internal, r.max, r.grade])]
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }))
    link.download = `progress-${student.register}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading>Internal marks, {student.semester}</Heading>
          <Button variant="light" onClick={download}><Download size={15} aria-hidden /> Download CSV</Button>
        </div>
        <ul className="divide-y divide-night/8">
          {results.map((r) => (
            <li key={r.course} className="flex items-center gap-3 py-3.5">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{name(r.course)}</span>
                <button type="button" disabled={asked.includes(r.course)} onClick={() => setAsked((a) => [...a, r.course])} className="text-xs text-night/55 underline underline-offset-2 disabled:no-underline">
                  {asked.includes(r.course) ? 'Re-evaluation requested (demo)' : 'Request re-evaluation'}
                </button>
              </span>
              <span className="text-sm tabular-nums">{r.internal}/{r.max}</span>
              <span className="grid size-10 place-items-center rounded-full bg-night font-display text-sm text-mint">{r.grade}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <Heading>Grade point average</Heading>
        <p className="font-display text-4xl font-semibold tracking-tight">{sgpa.at(-1)[1]}</p>
        <p className="text-sm text-night/55">Last semester, out of 10</p>
        <div className="mt-5 flex h-32 items-end gap-3">
          {sgpa.map(([term, value]) => (
            <div key={term} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs">
              <span className="tabular-nums">{value}</span>
              <span className="w-full rounded-t-xl bg-mint" style={{ height: `${value * 7}%` }} />
              <span className="text-night/50">{term}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
