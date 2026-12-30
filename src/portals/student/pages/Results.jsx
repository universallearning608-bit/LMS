import { Download } from 'lucide-react'
import { useState } from 'react'
import { colours } from '../components/CourseCover'
import { Button, ring } from '../components/ui'
import { courses, parts, results, sgpa, student } from '../data'

const course = (id) => courses.find((c) => c.id === id)
const sum = (pick) => results.reduce((n, r) => n + pick(r), 0)
const signed = (n) => (n > 0 ? `+${n}` : `${n}`)
const card = 'rounded-3xl border border-night/8 bg-white'
const label = 'text-xs text-night/55'
const faded = 'text-xs text-ink/60' // label on the dark panel
const big = 'font-display text-4xl font-bold tracking-tight tabular-nums'

/* The three numbers that matter, in one quiet strip. */
function Summary({ total, outOf }) {
  const latest = sgpa.at(-1)
  const change = (latest[1] - sgpa.at(-2)[1]).toFixed(1)
  const ahead = sum((r) => r.internal - r.average)
  const above = results.filter((r) => r.internal > r.average).length
  return (
    <section aria-label="Summary" className="relative isolate overflow-hidden rounded-3xl bg-night text-ink">
      <div aria-hidden className="absolute -top-44 -left-24 -z-10 size-96 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.3),transparent)]" />
      <div className="grid divide-white/10 max-md:divide-y md:grid-cols-3 md:divide-x">
      <div className="px-6 py-3">
        <h2 className={faded}>{student.semester} internal marks</h2>
        <p className={big}>{Math.round((total / outOf) * 100)}%</p>
        <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/12"><div className="h-full rounded-full bg-mint" style={{ width: `${(total / outOf) * 100}%` }} /></div>
        <p className={`mt-1.5 ${faded}`}>{total} of {outOf} marks</p>
      </div>
      <div className="flex items-end justify-between gap-4 px-6 py-3">
        <div>
          <h2 className={faded}>{latest[0]} grade point average</h2>
          <p className={big}>{latest[1]}</p>
          <p className={`mt-1.5 ${faded}`}>Up {change} on {sgpa.at(-2)[0]}</p>
        </div>
        <ol aria-label="Grade point average by semester" className="flex items-end gap-2">
          {sgpa.map(([term, value], i) => (
            <li key={term} className="grid w-8 justify-items-center gap-1">
              <span className="text-[11px] font-semibold tabular-nums">{value}</span>
              <span aria-hidden className={`w-3 rounded-full ${i === sgpa.length - 1 ? 'bg-mint' : 'bg-white/18'}`} style={{ height: `${(value - 7) * 2}rem` }} />
              <span className="text-[10px] whitespace-nowrap text-ink/45">{term}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="px-6 py-3">
        <h2 className={faded}>Against the class</h2>
        <p className={`${big} text-mint`}>{signed(ahead)}</p>
        <p className={`mt-1.5 ${faded}`}>marks over the class average, ahead in {above} of {results.length} subjects</p>
      </div>
      </div>
    </section>
  )
}

export default function Results() {
  const [asked, setAsked] = useState([])
  const [subject, setSubject] = useState('')
  const total = sum((r) => r.internal)
  const outOf = sum((r) => r.max)

  const download = () => {
    const rows = [['Subject', ...parts.map(([name]) => name), 'Internal marks', 'Out of', 'Grade'], ...results.map((r) => [course(r.course).name, ...r.split, r.internal, r.max, r.grade])]
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }))
    link.download = `progress-${student.register}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const extra = 'max-sm:hidden' // phones show the parts under the subject name instead
  const head = 'px-3 py-2.5 text-right text-xs font-medium text-night/45 first:pl-4 first:text-left last:pr-4 sm:first:pl-6 sm:last:pr-6'
  const cell = 'px-3 py-2.5 text-right tabular-nums first:pl-4 first:text-left last:pr-4 sm:first:pl-6 sm:last:pr-6'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>Internal marks so far. Internal assessment 2 starts 4 Jan.</p>
      </div>

      <Summary total={total} outOf={outOf} />

      <section aria-label="Mark statement" className={`${card} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
          <h2 className="font-display text-base font-bold tracking-tight">Mark statement</h2>
          <Button variant="light" className="h-9" onClick={download}><Download size={15} aria-hidden /> Download (CSV)</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm sm:min-w-[40rem]">
            <thead className="border-y border-night/8 bg-night/3">
              <tr>
                <th scope="col" className={head}>Subject</th>
                {parts.map(([name, max]) => <th key={name} scope="col" className={`${head} ${extra}`}>{name} <span className="text-night/30">/{max}</span></th>)}
                <th scope="col" className={head}>Total <span className="text-night/30">/50</span></th>
                <th scope="col" className={`${head} ${extra}`}>Class average</th>
                <th scope="col" className={head}>Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-night/6">
              {results.map((r) => {
                const c = course(r.course)
                return (
                  <tr key={r.course}>
                    <th scope="row" className={`${cell} font-normal`}>
                      <span className="flex items-center gap-3">
                        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl font-display text-xs font-bold text-white max-sm:hidden" style={{ background: `linear-gradient(205deg, ${colours[c.art][0]}, ${colours[c.art][1]} 85%)` }}>{c.code.slice(2)}</span>
                        <span aria-hidden className="h-8 w-1 shrink-0 rounded-full sm:hidden" style={{ background: colours[c.art][0] }} />
                        <span><span className="block font-semibold">{c.name}</span><span className={`${label} max-sm:hidden`}>{c.code}, {c.teacher}</span>
                          <span className={`block ${label} sm:hidden`}>{parts.map(([name], i) => `${name} ${r.split[i]}`).join(', ')}</span></span>
                      </span>
                    </th>
                    {r.split.map((value, i) => <td key={parts[i][0]} className={`${cell} ${extra} text-night/70`}>{value}</td>)}
                    <td className={`${cell} font-display text-lg font-bold`}>{r.internal}</td>
                    <td className={`${cell} ${extra}`}><span className="text-night/55">{r.average}</span><span className="ml-2 inline-block w-7 text-xs font-semibold text-[color-mix(in_srgb,var(--color-mint-deep)_55%,black)]">{signed(r.internal - r.average)}</span></td>
                    <td className={cell}><span className={`inline-grid h-8 w-10 place-items-center rounded-xl font-display text-sm font-bold ${r.grade === 'O' ? 'bg-mint text-night' : 'bg-night text-ink'}`}>{r.grade}</span></td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot className="border-t border-night/15 font-semibold">
              <tr>
                <th scope="row" className={cell}>All subjects</th>
                {parts.map(([name, max], i) => <td key={name} className={`${cell} ${extra}`}>{sum((r) => r.split[i])}<span className="font-normal text-night/40">/{max * results.length}</span></td>)}
                <td className={cell}>{total}<span className="font-normal text-night/40">/{outOf}</span></td>
                <td className={`${cell} ${extra} text-night/55`}>{sum((r) => r.average)}</td>
                <td className={cell} />
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-night/8 bg-night/3 px-6 py-3">
          <p role="status" className="text-sm text-night/60">
            {asked.length ? `Re-evaluation requested for ${asked.map((id) => course(id).name).join(', ')} (demo).` : 'Think a mark is wrong? Choose the subject and ask for a re-evaluation.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject to re-evaluate" className={`h-9 rounded-full border border-night/12 bg-white px-3 text-sm ${ring}`}>
              <option value="">Choose a subject</option>
              {results.filter((r) => !asked.includes(r.course)).map((r) => <option key={r.course} value={r.course}>{course(r.course).name}</option>)}
            </select>
            <Button className="h-9" disabled={!subject} onClick={() => { setAsked((a) => [...a, subject]); setSubject('') }}>Ask for re-evaluation</Button>
          </div>
        </div>
      </section>
    </div>
  )
}
