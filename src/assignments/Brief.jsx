/* The assignment as a student reads it; faculty see the same thing when previewing. */
import { ExternalLink } from 'lucide-react'
import { draw, prose } from '../content/rich'
import { niceWhen } from '../portals/teacher/lib/grades'
import { FileList } from './Files'
import { MODES, formatNames } from './model'

const Head = ({ children }) => <h3 className="font-display text-base font-semibold">{children}</h3>

export default function Brief({ a }) {
  const facts = [
    ['Total marks', a.max], ['Deadline', niceWhen(a.due)], ['Late work', a.allowLate ? 'Accepted, marked late' : 'Not accepted'], ['Attempts', a.attempts],
    ['Hand in', MODES.find(([id]) => id === a.mode)[1]], ['Done', a.group ? `In groups of ${a.groupSize}` : 'Individually'],
    ...(a.mode === 'text' ? [] : [['Formats', formatNames(a)], ['Largest file', `${a.maxMB} MB`]]),
  ]
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-night/4 p-4 sm:grid-cols-4">
        {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-night/50">{k}</dt><dd className="text-sm font-semibold">{v}</dd></div>)}
      </dl>
      {a.brief && <p className="text-sm whitespace-pre-wrap">{a.brief}</p>}
      {a.objectives && <div><Head>Objectives</Head><ul className="mt-1 list-disc pl-5 text-sm">{a.objectives.split('\n').filter((l) => l.trim()).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
      {a.instructions && <div><Head>Instructions</Head><div className={prose} dangerouslySetInnerHTML={{ __html: draw(a.instructions) }} /></div>}
      {a.topics && <p className="text-sm"><strong>Topics covered:</strong> {a.topics}</p>}
      {a.rubric.length > 0 && <div><Head>Grading criteria</Head><ul className="mt-1 divide-y divide-night/8 text-sm">{a.rubric.map((r) => <li key={r.id} className="flex justify-between py-1.5"><span>{r.name}</span><span className="font-semibold tabular-nums">{r.max} marks</span></li>)}</ul></div>}
      {(a.refs.length > 0 || a.links.length > 0) && (
        <div className="space-y-2">
          <Head>Reference materials</Head>
          <FileList files={a.refs} />
          {a.links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-medium underline underline-offset-4"><ExternalLink size={15} aria-hidden /> {l.title || l.url}</a>)}
        </div>
      )}
    </div>
  )
}
