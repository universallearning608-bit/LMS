import { useState } from 'react'
import { Button, Card, Heading } from '../../../../components/portal/ui'
import { Bar, Chip, FormDrawer, Table, link, note } from '../../components/kit'
import { active, finalMark, gradeItems, gradeLetter, niceWhen, total } from '../../lib/grades'
import { csv, download, xlsx } from '../../lib/office'
import { uid, updateClass } from '../../services/teacherApi'

export default function Gradebook({ cls }) {
  const [panel, setPanel] = useState(null)
  const students = active(cls)
  const items = gradeItems(cls)
  const w = cls.rules.weights
  const rows = () => [['Name', 'Register number', ...items.map((i) => `${i.title} (${i.max})`), 'Total %', 'Grade'],
    ...students.map((s) => { const t = total(cls, s.id); return [s.name, s.register, ...items.map((i) => finalMark(cls, i, s.id) ?? ''), t ?? '', gradeLetter(t)] })]
  const nameOf = (sid) => cls.students.find((s) => s.id === sid)?.name
  const titleOf = (id) => items.find((i) => i.id === id)?.title ?? 'Removed item'

  return (
    <>
      <Bar>
        <p className={`mr-auto ${note}`}>Assignments {w.assignment}%, exams {w.exam}%, attendance {w.attendance}%</p>
        <Button variant="light" onClick={() => download(`${cls.code} grades.xlsx`, xlsx(rows()))}>Excel</Button>
        <Button variant="light" onClick={() => download(`${cls.code} grades.csv`, csv(rows()))}>CSV</Button>
        <Button variant="light" disabled={!items.length} onClick={() => setPanel('moderate')}>Moderate</Button>
        <Button disabled={!items.length} onClick={() => updateClass(cls.id, (c) => { c.rules.released = !c.rules.released }, `${cls.rules.released ? 'Withdrew' : 'Released'} results`)}>{cls.rules.released ? 'Withdraw results' : 'Release results'}</Button>
      </Bar>
      {cls.rules.released && <p className="mb-3"><Chip tone="good">Results released</Chip></p>}
      <Table head={['Student', ...items.map((i) => `${i.title} (${i.max})`), 'Total', 'Grade']} empty="Add students first." rows={students.map((s) => {
        const t = total(cls, s.id)
        return { key: s.id, cells: [<span className="font-medium whitespace-nowrap">{s.name}</span>, ...items.map((i) => finalMark(cls, i, s.id) ?? '-'), <strong>{t == null ? '-' : `${t}%`}</strong>, <Chip tone={t != null && t < cls.rules.pass ? 'bad' : 'plain'}>{gradeLetter(t)}</Chip>] }
      })} />

      {Object.keys(cls.moderation).length > 0 && (
        <Card className="mt-4">
          <Heading>Moderation applied</Heading>
          <ul className="text-sm">{Object.entries(cls.moderation).map(([id, m]) => <li key={id} className="flex justify-between gap-3 py-1.5"><span>{titleOf(id)}: {m.add > 0 && '+'}{m.add} marks. {m.reason}</span><button type="button" className={link} onClick={() => updateClass(cls.id, (c) => { delete c.moderation[id] }, `Removed moderation on ${titleOf(id)}`)}>Remove</button></li>)}</ul>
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
        <p className="mt-2 text-xs text-night/45">To change a mark, do it on the assignment or exam; the change is recorded below.</p>
      </Card>

      <Card className="mt-4">
        <Heading>Mark change history</Heading>
        <ul className="max-h-60 overflow-y-auto text-sm">
          {cls.log.filter((l) => /marked|changed|entered|question \d|moderat|results/i.test(l.text)).map((l, i) => <li key={i} className="flex justify-between gap-3 py-1.5"><span>{l.text}</span><span className="shrink-0 text-night/45">{niceWhen(l.at)}</span></li>)}
        </ul>
        {!cls.log.some((l) => /marked|changed|entered|question \d|moderat|results/i.test(l.text)) && <p className={note}>No marks have been changed yet.</p>}
      </Card>

      {panel === 'moderate' && (
        <FormDrawer title="Moderate marks" submit="Apply" onClose={() => setPanel(null)}
          fields={[{ name: 'item', label: 'Item', type: 'select', options: items.map((i) => [i.id, i.title]) }, { name: 'add', label: 'Marks to add (use a minus to take away)', type: 'number', min: -100, max: 100, required: true }, { name: 'reason', label: 'Reason', required: true }]}
          onSubmit={({ item, add, reason }) => updateClass(cls.id, (c) => { if (add) c.moderation[item] = { add, reason }; else delete c.moderation[item] }, `Moderated ${titleOf(item)} by ${add}: ${reason}`)} />
      )}
      {panel === 'review' && (
        <FormDrawer title="Log a request" onClose={() => setPanel(null)}
          fields={[{ name: 'sid', label: 'Student', type: 'select', options: students.map((s) => [s.id, s.name]) }, { name: 'item', label: 'Item', type: 'select', options: items.map((i) => [i.id, i.title]) }, { name: 'reason', label: 'Reason', type: 'textarea', required: true }]}
          onSubmit={(v) => updateClass(cls.id, (c) => { c.reviews.push({ ...v, id: uid(), status: 'open', note: '' }) }, `Re-evaluation requested for ${nameOf(v.sid)}`)} />
      )}
      {panel?.status === 'open' && (
        <FormDrawer title="Reply and close" submit="Close request" onClose={() => setPanel(null)} fields={[{ name: 'note', label: 'Reply', type: 'textarea', required: true }]}
          onSubmit={({ note: reply }) => updateClass(cls.id, (c) => { Object.assign(c.reviews.find((r) => r.id === panel.id), { status: 'closed', note: reply }) }, `Closed re-evaluation for ${nameOf(panel.sid)}`)} />
      )}
    </>
  )
}
