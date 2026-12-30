import { useState } from 'react'
import { Button, Card, Drawer, Heading, ring } from '../../../../components/portal/ui'
import { Bar, Chip, FormDrawer, Pick, Table, link, note } from '../../components/kit'
import { active, breakdown, examResult, finalMark, gradeItems, gradeLetter, moderationFor, niceWhen, total } from '../../lib/grades'
import { csv, download, xlsx } from '../../lib/office'
import { confirm } from '../../services/notify'
import { uid, updateClass } from '../../services/teacherApi'

const signed = (n) => `${n > 0 ? '+' : ''}${n}`

export default function Gradebook({ cls }) {
  const [panel, setPanel] = useState(null)
  const [who, setWho] = useState('')
  const students = active(cls)
  const items = gradeItems(cls)
  const w = cls.rules.weights
  const rows = () => [['Name', 'Register number', ...items.map((i) => `${i.title} (${i.max})`), 'Total %', 'Grade', 'Released total %'],
    ...students.map((s) => { const t = total(cls, s.id); return [s.name, s.register, ...items.map((i) => finalMark(cls, i, s.id) ?? ''), t ?? '', gradeLetter(t, cls), total(cls, s.id, true) ?? ''] })]
  const nameOf = (sid) => cls.students.find((s) => s.id === sid)?.name
  const titleOf = (id) => items.find((i) => i.id === id)?.title ?? 'Removed item'
  const moderations = [
    ...Object.entries(cls.moderation).map(([id, m]) => ({ id, ...m })),
    ...Object.entries(cls.adjust ?? {}).flatMap(([id, by]) => Object.entries(by).map(([sid, m]) => ({ id, sid, ...m }))),
  ]
  const history = (cls.history ?? []).filter((h) => !who || h.sid === who)
  const drafts = students.reduce((n, s) => n + items.filter((i) => finalMark(cls, i, s.id) != null && !i.released(s.id)).length, 0)

  /* an exam is published as a whole, so it waits until everyone who sat it is marked */
  const ended = (e) => (e.end || e.start) < new Date().toLocaleString('sv').slice(0, 16).replace(' ', 'T')
  const unmarked = (e) => Object.keys(e.work).some((sid) => examResult(e, sid).pending)
  const held = cls.exams.filter((e) => e.published && !e.results && (!ended(e) ? Object.keys(e.work).length > 0 : unmarked(e)))

  /* releasing publishes every complete mark */
  const release = async () => {
    if (!(await confirm('Release results?', `Students will see completed marks, their feedback and their overall grade.${held.length ? ` Held back until it has ended and everyone is marked: ${held.map((e) => e.title).join(', ')}.` : ''}`, 'Release'))) return
    updateClass(cls.id, (c) => {
      for (const a of c.assignments) if (a.published) for (const x of Object.values(a.work)) if (x.marks != null && !x.returned) x.released = true
      for (const e of c.exams) if (e.published && ended(e) && !unmarked(e)) e.results = true
      c.rules.released = true
    }, 'Released results')
  }
  const unrelease = async () => {
    if (await confirm('Withdraw results?', 'Overall grades are hidden again. Marks already published on single items stay visible.', 'Withdraw')) updateClass(cls.id, (c) => { c.rules.released = false }, 'Withdrew results')
  }
  const moderate = ({ item, sid, add, reason }) => updateClass(cls.id, (c) => {
    if (sid) {
      const list = ((c.adjust ??= {})[item] ??= {})
      if (add) list[sid] = { add, reason }; else delete list[sid]
    } else if (add) c.moderation[item] = { add, reason }
    else delete c.moderation[item]
  }, `Moderated ${titleOf(item)}${sid ? ` for ${nameOf(sid)}` : ''} by ${signed(add)}: ${reason}`, `Moderation: ${reason}`)

  return (
    <>
      <Bar>
        <p className={`mr-auto ${note}`}>Assignments {w.assignment}%, exams {w.exam}%, attendance {w.attendance}%</p>
        <Button variant="light" onClick={() => download(`${cls.code} grades.xlsx`, xlsx(rows()))}>Excel</Button>
        <Button variant="light" onClick={() => download(`${cls.code} grades.csv`, csv(rows()))}>CSV</Button>
        <Button variant="light" disabled={!items.length} onClick={() => setPanel('moderate')}>Moderate</Button>
        {cls.rules.released
          ? <Button onClick={unrelease}>Withdraw results</Button>
          : <Button disabled={!items.length} onClick={release}>Release results</Button>}
      </Bar>
      <p className="mb-3 flex flex-wrap items-center gap-2">
        <Chip tone={cls.rules.released ? 'good' : 'plain'}>{cls.rules.released ? 'Results released' : 'Overall grades not released'}</Chip>
        {drafts > 0 && <Chip tone="warn">{drafts} draft mark{drafts > 1 && 's'} students cannot see</Chip>}
        {cls.rules.released && held.length > 0 && <Chip tone="warn">Held back: {held.map((e) => e.title).join(', ')}</Chip>}
        <span className={note}>Choose a mark to see its history. A dot marks a draft.</span>
      </p>
      <Table head={['Student', ...items.map((i) => `${i.title} (${i.max})`), 'Total', 'Grade', 'Student sees']} empty="Add students first." rows={students.map((s) => {
        const t = total(cls, s.id)
        const seen = total(cls, s.id, true)
        return { key: s.id, cells: [<span className="font-medium whitespace-nowrap">{s.name}</span>, ...items.map((i) => {
          const m = finalMark(cls, i, s.id)
          return m == null ? '-' : <button type="button" aria-label={`${s.name}, ${i.title}: ${m}${i.released(s.id) ? '' : ', draft'}`} onClick={() => setPanel({ mark: i.id, sid: s.id })} className={`rounded px-1 tabular-nums underline-offset-4 hover:underline ${ring}`}>{m}{!i.released(s.id) && <span aria-hidden className="ml-1 inline-block size-1.5 rounded-full bg-warning align-middle" />}</button>
        }), <strong>{t == null ? '-' : `${t}%`}</strong>, <Chip tone={t != null && t < cls.rules.pass ? 'bad' : 'plain'}>{gradeLetter(t, cls)}</Chip>, cls.rules.released ? (seen == null ? '-' : `${seen}%, ${gradeLetter(seen, cls)}`) : <span className={note}>Not released</span>] }
      })} />

      {moderations.length > 0 && (
        <Card className="mt-4">
          <Heading>Moderation applied</Heading>
          <ul className="text-sm">{moderations.map((m) => <li key={m.id + (m.sid ?? '')} className="flex justify-between gap-3 py-1.5"><span>{titleOf(m.id)}, {m.sid ? nameOf(m.sid) : 'whole class'}: {signed(m.add)} marks. {m.reason}</span><button type="button" className={link} onClick={() => updateClass(cls.id, (c) => { if (m.sid) delete c.adjust[m.id][m.sid]; else delete c.moderation[m.id] }, `Removed moderation on ${titleOf(m.id)}`)}>Remove</button></li>)}</ul>
        </Card>
      )}

      <Card className="mt-4">
        <div className="flex items-baseline justify-between gap-3"><Heading>Re-evaluation requests</Heading><button type="button" className={link} disabled={!items.length || !students.length} onClick={() => setPanel('review')}>Log a request</button></div>
        <ul className="divide-y divide-night/8 text-sm">
          {cls.reviews.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span><strong>{nameOf(r.sid)}</strong>, {titleOf(r.item)}<span className="block text-night/55">{r.reason}{r.note && ` Reply: ${r.note}`}</span></span>
              {r.status === 'open' ? <button type="button" className={link} onClick={() => setPanel(r)}>Reply</button> : <Chip tone="good">Closed</Chip>}
            </li>
          ))}
        </ul>
        {!cls.reviews.length && <p className={note}>No requests.</p>}
        <p className="mt-2 text-xs text-night/45">To change a mark, open it on the assignment or assessment, or use Moderate. The change is recorded below.</p>
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading>Mark change history</Heading>
          <span className="flex flex-wrap items-center gap-3">
            <Pick label="Student" value={who} onChange={setWho} options={[['', 'All students'], ...students.map((s) => [s.id, s.name])]} />
            <button type="button" className={link} disabled={!history.length} onClick={() => download(`${cls.code} mark history.csv`, csv([['When', 'Student', 'Item', 'Previous', 'New', 'Reason'], ...history.map((h) => [h.at, nameOf(h.sid), h.title, h.from ?? '', h.to ?? '', h.reason])]))}>Export</button>
          </span>
        </div>
        <History list={history.slice(0, 100)} name={nameOf} />
      </Card>

      {panel === 'moderate' && (
        <FormDrawer title="Moderate marks" submit="Apply" onClose={() => setPanel(null)}
          fields={[{ name: 'item', label: 'Item', type: 'select', options: items.map((i) => [i.id, i.title]) }, { name: 'sid', label: 'Who', type: 'select', options: [['', 'Whole class'], ...students.map((s) => [s.id, s.name])] }, { name: 'add', label: 'Marks to add (use a minus to take away, 0 to remove)', type: 'number', min: -100, max: 100, required: true }, { name: 'reason', label: 'Reason', required: true }]}
          onSubmit={moderate} />
      )}
      {panel?.mark && <MarkDrawer cls={cls} item={items.find((i) => i.id === panel.mark)} sid={panel.sid} name={nameOf(panel.sid)} onClose={() => setPanel(null)} />}
      {panel === 'review' && (
        <FormDrawer title="Log a request" onClose={() => setPanel(null)}
          fields={[{ name: 'sid', label: 'Student', type: 'select', options: students.map((s) => [s.id, s.name]) }, { name: 'item', label: 'Item', type: 'select', options: items.map((i) => [i.id, i.title]) }, { name: 'reason', label: 'Reason', type: 'textarea', required: true }]}
          onSubmit={(v) => updateClass(cls.id, (c) => { c.reviews.push({ ...v, id: uid(), status: 'open', note: '', at: new Date().toISOString() }) }, `Re-evaluation requested for ${nameOf(v.sid)}`)} />
      )}
      {panel?.status === 'open' && (
        <FormDrawer title="Reply and close" submit="Close request" onClose={() => setPanel(null)} fields={[{ name: 'note', label: 'Reply', type: 'textarea', required: true }]}
          onSubmit={({ note: reply }) => updateClass(cls.id, (c) => { Object.assign(c.reviews.find((r) => r.id === panel.id), { status: 'closed', note: reply }) }, `Closed re-evaluation for ${nameOf(panel.sid)}`)} />
      )}
    </>
  )
}

function History({ list, name }) {
  if (!list.length) return <p className={note}>No marks have been changed yet.</p>
  return (
    <ul className="max-h-72 divide-y divide-night/6 overflow-y-auto text-sm">
      {list.map((h, i) => (
        <li key={i} className="flex flex-wrap justify-between gap-x-3 py-2">
          <span><strong>{name(h.sid)}</strong>, {h.title}: <span className="tabular-nums">{h.from ?? 'no mark'} → {h.to ?? 'no mark'}</span><span className="block text-night/55">{h.reason}</span></span>
          <span className="shrink-0 text-night/45">{niceWhen(h.at)}</span>
        </li>
      ))}
    </ul>
  )
}

function MarkDrawer({ cls, item, sid, name, onClose }) {
  const moderated = moderationFor(cls, item.id, sid)
  const late = item.penalty(sid)
  const { parts } = breakdown(cls, sid)
  return (
    <Drawer title={`${name}: ${item.title}`} onClose={onClose}>
      <p className="font-display text-3xl font-semibold tabular-nums">{finalMark(cls, item, sid)} / {item.max}</p>
      <p className={`mt-1 ${note}`}>Marked {item.raw(sid)}{late > 0 && `, late penalty −${late}`}{moderated !== 0 && `, moderation ${signed(moderated)}`}. {item.released(sid) ? 'Published to the student.' : 'Draft: the student cannot see it.'}</p>
      <p className={`mt-3 ${note}`}>{parts.filter((p) => p.weight).map((p) => `${p.name} ${p.percent ?? '-'}%`).join(', ')}</p>
      <h3 className="mt-4 mb-1 font-display text-base font-semibold">History</h3>
      <History list={(cls.history ?? []).filter((h) => h.sid === sid && h.item === item.id)} name={() => name} />
    </Drawer>
  )
}
