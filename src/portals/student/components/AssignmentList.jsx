/* The Assignments page, laid out as a planner: the deadlines on a two-week strip, then the queue of work
   beside everything about the one picked. On small screens a tap opens the assignment directly. */
import { ArrowRight, BookOpen, Check, ChevronDown, ClipboardList, Clock, ExternalLink, Repeat, Upload, Users } from 'lucide-react'
import { FileList } from '../../../assignments/Files'
import { TONE, formatNames, lateRule } from '../../../assignments/model'
import { draw, prose } from '../../../content/rich'
import { Chip } from '../../teacher/components/kit'
import { niceWhen } from '../../teacher/lib/grades'
import { educatorOf } from '../services/learning'
import { Initials } from './deco'
import { finalOf } from './myAssignments'
import { Button, ring, tones } from './ui'

/* the strong colour that goes with each soft class tone */
const accent = { mint: 'bg-mint', sky: 'bg-rotation-3', butter: 'bg-rotation-1', lilac: 'bg-rotation-4' }
const warm = 'text-[color-mix(in_srgb,var(--color-rotation-2)_55%,black)]'
const midnight = (at) => new Date(at).setHours(0, 0, 0, 0)
const daysTo = (at) => Math.round((midnight(at) - midnight(Date.now())) / 86400000)
const addDays = (n) => { const d = new Date(midnight(Date.now())); d.setDate(d.getDate() + n); return d }
const date = (d, options) => d.toLocaleDateString('en-GB', options)
const days = (n) => `${n} day${n === 1 ? '' : 's'}`
const handedIn = (r) => Boolean(r.w) && !r.w.returned
const overdue = (r) => r.todo && new Date(r.due) < new Date()
const closed = (r) => r.status === 'Pending' && Boolean(r.reason)

/* the big figure at the end of a row */
function figure(r) {
  if (r.status === 'Evaluated') return { top: finalOf(r), bottom: `of ${r.a.max}` }
  if (handedIn(r)) return { icon: true, bottom: 'sent' }
  if (closed(r)) return { top: '–', bottom: 'closed' }
  const n = daysTo(r.due)
  if (overdue(r)) return { top: n === 0 ? '!' : -n, bottom: n === 0 ? 'late' : n === -1 ? 'day late' : 'days late', late: true }
  return { top: n, bottom: n === 1 ? 'day left' : 'days left', late: n <= 2 }
}

function sentence(r) {
  if (r.status === 'Evaluated') return 'Marked by your teacher'
  if (handedIn(r)) return `Submitted ${niceWhen(r.w.at)}`
  if (closed(r)) return 'Closed, not submitted'
  const n = daysTo(r.due)
  if (overdue(r)) return `${n === 0 ? 'Deadline passed today' : `${days(-n)} overdue`}. You can still submit.`
  return n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `${days(n)} to go`
}

const action = (r) => (r.w?.returned ? 'Correct and resubmit' : r.status === 'Evaluated' ? 'See full result' : r.w ? 'View submission' : r.reason ? 'View task' : r.draft ? 'Continue draft' : 'Start assignment')

/* the figures at the top, which double as the filters */
const FILTERS = [
  ['todo', 'To do', (r) => r.todo, 'bg-rotation-2'],
  ['sent', 'With teacher', (r) => handedIn(r) && r.status !== 'Evaluated', 'bg-rotation-3'],
  ['marked', 'Marked', (r) => r.status === 'Evaluated', 'bg-mint'],
  ['closed', 'Closed', closed, 'bg-night/25'],
]
const SECTIONS = [['Overdue', overdue], ['Coming up', (r) => r.todo], ['With your teacher', (r) => handedIn(r) && r.status !== 'Evaluated'], ['Marked', (r) => r.status === 'Evaluated'], ['Closed', () => true]]

export default function AssignmentList({ rows, marked, view, setView, open }) {
  const { filter = 'all', classId, selected } = view
  const set = (change) => setView({ ...view, ...change })
  const isNew = (r) => marked.includes(r.a.id)
  const classes = [...new Map(rows.map((r) => [r.c.id, r.c]))]
  const inClass = rows.filter((r) => !classId || r.c.id === classId)
  const fits = FILTERS.find(([k]) => k === filter)?.[2]
  let left = fits ? inClass.filter(fits) : inClass
  const sections = SECTIONS.map(([title, test]) => {
    const mine = left.filter(test)
    left = left.filter((r) => !mine.includes(r))
    return [title, title === 'Marked' ? mine.reverse() : mine]
  }).filter(([, mine]) => mine.length)
  const queue = sections.flatMap(([, mine]) => mine)
  const current = queue.find((r) => r.key === selected) ?? queue[0]

  /* beside the queue there is room for the details; on a phone there is not */
  const pick = (r) => (window.matchMedia('(min-width: 1024px)').matches ? set({ selected: r.key }) : open(r.key))

  const todo = rows.filter((r) => r.todo)
  const late = todo.filter(overdue).length
  const headline = !rows.length ? 'Nothing set yet' : !todo.length ? 'You are all caught up' : late ? `${late} overdue, ${todo.length - late} coming up` : `${todo.length} to submit`
  const nextUp = todo.find((r) => !overdue(r))

  /* a fortnight that starts a little before today, so that what has just slipped is still on it */
  const from = Math.max(-6, Math.min(-2, ...todo.map((r) => daysTo(r.due))))
  const strip = Array.from({ length: 14 }, (_, i) => ({ n: from + i, d: addDays(from + i), due: inClass.filter((r) => daysTo(r.due) === from + i) }))
  const jump = (r) => { set({ filter: 'all', selected: r.key }); if (!window.matchMedia('(min-width: 1024px)').matches) open(r.key) }

  return (
    <div className="space-y-4">
      <section aria-label="Your progress" className="overflow-hidden rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{headline}</h2>
            <p className="mt-0.5 text-sm text-night/55">{nextUp ? `Next deadline: ${nextUp.a.title}, ${niceWhen(nextUp.due)}` : `${rows.filter(handedIn).length} of ${rows.length} submitted`}</p>
          </div>
          <label className="relative">
            <select aria-label="Class" value={classId} onChange={(e) => set({ classId: e.target.value })} className={`h-10 appearance-none rounded-lg border border-night/12 bg-white pr-9 pl-3.5 text-sm font-medium hover:border-night/30 ${ring}`}><option value="">All classes</option>{classes.map(([id, c]) => <option key={id} value={id}>{c.subject}</option>)}</select>
            <ChevronDown size={15} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-night/45" />
          </label>
        </div>

        <div role="group" aria-label="Status" className="mt-4 grid grid-cols-2 gap-px border-t border-night/8 bg-night/8 sm:grid-flow-col sm:grid-cols-none sm:auto-cols-fr">
          {[['all', 'All work', () => true, 'bg-night'], ...FILTERS].map(([k, name, test, color]) => {
            const n = inClass.filter(test).length
            if (k === 'closed' && !n) return null
            return (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => set({ filter: k })} className={`group relative bg-white px-5 py-3 text-left transition-colors duration-200 ease-out hover:bg-night/3 aria-pressed:bg-night/4 sm:px-6 ${ring} focus-visible:-outline-offset-2`}>
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-night opacity-0 transition-opacity duration-200 group-aria-pressed:opacity-100" />
                <span className="block font-display text-2xl leading-none font-bold tabular-nums">{n}</span>
                <span className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-night/55 group-aria-pressed:text-night"><span aria-hidden className={`size-2 rounded-full ${color}`} />{name}</span>
              </button>
            )
          })}
        </div>

        <ol aria-label="Deadlines over two weeks" className="flex overflow-x-auto border-t border-night/8 bg-night/2 px-3 py-2 sm:px-4">
          {strip.map(({ n, d, due }) => (
            <li key={n} className="min-w-12 flex-1">
              <button type="button" disabled={!due.length} onClick={() => jump(due.find((r) => r.todo) ?? due[0])} aria-label={`${date(d, { day: 'numeric', month: 'long' })}${due.length ? `: ${due.map((r) => r.a.title).join(', ')}` : ': nothing due'}`}
                className={`flex w-full flex-col items-center gap-1 rounded-lg py-1.5 transition-colors enabled:hover:bg-night/5 ${ring}`}>
                <span className={`text-[10px] font-semibold uppercase ${n === 0 ? 'text-night' : 'text-night/40'}`}>{n === 0 ? 'Today' : date(d, { weekday: 'short' })}</span>
                <span className={`grid size-8 place-items-center rounded-full text-sm tabular-nums ${n === 0 ? 'bg-night font-bold text-ink' : due.length ? 'bg-white font-bold ring-1 ring-night/15' : 'text-night/45'}`}>{d.getDate()}</span>
                <span aria-hidden className="flex h-1 items-center gap-0.5">
                  {due.map((r) => <span key={r.key} className={`h-1 w-3 rounded-full ${r.todo ? (overdue(r) ? 'bg-rotation-2' : accent[r.c.tone]) : 'bg-night/20'}`} />)}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {current ? (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section aria-label="Your assignments" className="overflow-hidden rounded-2xl border border-night/8 bg-white">
            {sections.map(([title, mine]) => (
              <div key={title}>
                <h2 className={`border-b border-night/6 px-4 pt-4 pb-2 text-xs font-bold ${title === 'Overdue' ? warm : 'text-night'}`}>{title} ({mine.length})</h2>
                <ul className="divide-y divide-night/6">
                  {mine.map((r) => {
                    const f = figure(r)
                    const on = r.key === current.key
                    return (
                      <li key={r.key}>
                        <button type="button" aria-current={on ? 'true' : undefined} onClick={() => pick(r)} className={`flex w-full items-center gap-3 relative px-4 py-3.5 text-left transition-colors duration-200 hover:bg-night/4 lg:aria-[current=true]:bg-mint/20 ${ring} focus-visible:-outline-offset-2`}>
                          {on && <span aria-hidden className="absolute inset-y-0 left-0 hidden w-0.75 bg-night lg:block" />}
                          <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-lg text-xs font-bold ${tones[r.c.tone]}`}>{r.c.subject.split(/\s+/).map((x) => x[0]).slice(0, 2).join('')}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="line-clamp-2 text-sm font-semibold">{r.a.title}</span>
                              {isNew(r) && <span className="shrink-0 rounded-full bg-rotation-2 px-1.5 text-[10px] font-bold text-night">New</span>}
                            </span>
                            <span className="block truncate text-xs opacity-60">{r.c.subject}, {r.a.kind.toLowerCase()}</span>
                          </span>
                          <span className={`grid w-14 shrink-0 justify-items-center leading-none ${f.late ? warm : ''}`}>
                            {f.icon ? <Check size={20} aria-hidden /> : <span className="font-display text-xl font-bold tabular-nums">{f.top}</span>}
                            <span className="mt-1 text-[10px] opacity-70">{f.bottom}</span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </section>
          <Preview key={current.key} row={current} open={open} />
        </div>
      ) : <p className="rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55">{rows.length ? 'No assignment matches.' : 'No assignments have been set for you yet.'}</p>}
    </div>
  )
}

const Block = ({ title, children }) => <div><h3 className="mb-2 text-sm font-semibold">{title}</h3>{children}</div>

function Preview({ row, open }) {
  const { c, a, w, status } = row
  const teacher = educatorOf(c)
  const done = status === 'Evaluated'
  const attempts = w?.attempt ?? (w ? 1 : 0)
  const facts = [
    [Upload, 'Hand in', [a.mode !== 'text' && `${formatNames(a)} up to ${a.maxMB} MB`, a.mode !== 'files' && 'Written response'].filter(Boolean).join(', and ')],
    [Clock, 'If late', lateRule(a)],
    [Repeat, 'Attempts', `${attempts} of ${a.attempts} used`],
    [Users, 'Work', a.group ? `Group of ${a.groupSize}` : 'On your own'],
  ]

  return (
    <article aria-label="Selected assignment" className="hidden overflow-hidden rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto">
      <div className="flex items-center justify-between gap-3 border-b border-night/8 px-6 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-night text-mint"><ClipboardList size={16} /></span>
          <p className="min-w-0 leading-tight"><span className="block truncate text-sm font-bold">{c.subject}</span><span className="block truncate text-xs text-night/55">{c.code} · {a.kind.toLowerCase()}</span></p>
        </div>
        <Chip tone={closed(row) ? 'bad' : TONE[status]}>{closed(row) ? 'Closed' : status}</Chip>
      </div>
      <header className="px-6 pt-5">
        <h2 className="font-display text-2xl leading-tight font-bold tracking-tight">{a.title}</h2>
        <div className="mt-3 flex items-center gap-2.5">
          <Initials name={teacher.name} className="size-8 text-[11px]" />
          <p className="text-sm">Set by <span className="font-semibold">{teacher.name}</span></p>
        </div>
      </header>

      <div className="space-y-5 px-6 py-5">
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${overdue(row) ? 'bg-rotation-2/10' : 'bg-night/4'}`}>
          <p className="min-w-0">
            <span className={`block font-display text-lg font-semibold ${overdue(row) ? warm : ''}`}>{sentence(row)}</span>
            <span className="block text-xs text-night/55">Due {niceWhen(row.due)}{row.due !== a.due && ' (extended)'}. {a.max} marks.</span>
          </p>
          <Button onClick={() => open(row.key)}>{action(row)} <ArrowRight size={15} aria-hidden /></Button>
        </div>

        {done && (
          <div className="flex items-center gap-5 rounded-2xl bg-mint/20 p-4">
            <p className="shrink-0 font-display text-4xl font-bold tabular-nums">{finalOf(row)}<span className="text-base text-night/45">/{a.max}</span></p>
            <p className="min-w-0 text-sm text-night/70">{w.feedback || 'No written feedback.'}</p>
          </div>
        )}
        {w?.returned && <p className="rounded-2xl bg-rotation-2/15 px-4 py-3 text-sm"><strong>Returned for correction.</strong> {w.returned.note}</p>}

        {(a.brief || a.instructions || a.objectives) && (
          <Block title="What to do">
            <div className="space-y-2 text-sm leading-relaxed whitespace-pre-wrap text-night/70">
              {a.brief && <p>{a.brief}</p>}
              {a.instructions && <div className={`${prose} whitespace-normal`} dangerouslySetInnerHTML={{ __html: draw(a.instructions) }} />}
              {a.objectives && <p><span className="font-medium text-night">Aim:</span> {a.objectives}</p>}
            </div>
          </Block>
        )}

        {a.rubric.length > 0 && (
          <Block title="How it is marked">
            <ul className="space-y-2.5">
              {a.rubric.map((x) => {
                const got = done ? w.scores?.[x.id] : undefined
                return (
                  <li key={x.id}>
                    <p className="flex justify-between gap-3 text-sm"><span>{x.name}</span><span className="font-semibold tabular-nums">{got == null ? `${x.max} marks` : `${got}/${x.max}`}</span></p>
                    <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-night/8"><span className="block h-full rounded-full bg-night" style={{ width: `${((got ?? x.max) / (got == null ? a.max : x.max)) * 100}%` }} /></span>
                  </li>
                )
              })}
            </ul>
          </Block>
        )}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-night/8 pt-4">
          {facts.map(([Icon, name, value]) => (
            <div key={name} className="flex gap-2.5">
              <Icon size={16} aria-hidden className="mt-0.5 shrink-0 text-night/40" />
              <div className="min-w-0"><dt className="text-xs text-night/50">{name}</dt><dd className="text-sm font-medium">{value}</dd></div>
            </div>
          ))}
        </dl>

        {a.refs?.length > 0 && <Block title="Files from your teacher"><FileList files={a.refs} /></Block>}
        {a.links?.length > 0 && (
          <Block title="Useful links">
            <ul className="space-y-1 text-sm">
              {a.links.map((l, i) => <li key={i}><a href={l.url ?? l} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1.5 underline underline-offset-2 ${ring}`}><ExternalLink size={13} aria-hidden /> {l.title || l.url || l}</a></li>)}
            </ul>
          </Block>
        )}
        {a.topics && <p className="flex items-start gap-2 text-xs text-night/55"><BookOpen size={14} aria-hidden className="mt-0.5 shrink-0" /> Topics: {a.topics}</p>}
        {done && w.scores == null && a.rubric.length > 0 && <p className="text-xs text-night/50">Marks were given as a total, not per criterion.</p>}
      </div>
    </article>
  )
}
