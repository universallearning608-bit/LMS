/* Teacher's OBE summary: coverage, gaps and the downloadable report. */
import { Download } from 'lucide-react'
import { Button } from '../components/portal/ui'
import { download } from '../portals/teacher/lib/office'
import { Chip, note } from '../portals/teacher/components/kit'
import { cleanDoc } from './model'
import { analyse } from './obe'
import { obeReportBlob } from './report'

const Table = ({ head, rows }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[34rem] text-left text-sm">
      <thead><tr className="border-b border-night/8 text-night/50">{head.map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-night/6">{rows.map(([key, cells]) => <tr key={key}>{cells.map((c, i) => <td key={i} className="py-2 pr-4 align-top">{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
)
const missing = (text) => <Chip tone="warn">{text}</Chip>

export default function Summary({ cls, doc, state = 'Draft' }) {
  const d = cleanDoc(doc)
  const a = analyse(d, cls.programme)
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[['CLOs', a.clos.length], ['Taught in a unit', `${a.taught}%`], ['Assessed', `${a.assessed}%`], ['Mapped to PO / PSO', `${a.aligned}%`]].map(([k, v]) => (
          <div key={k} className="flex flex-col-reverse rounded-2xl bg-night/4 p-3"><dt className="text-xs text-night/55">{k}</dt><dd className="font-display text-2xl font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>

      {a.gaps.length ? (
        <div role="status" className="rounded-2xl bg-warning/15 px-4 py-3 text-sm">
          <p className="font-semibold">Incomplete mapping ({a.gaps.length})</p>
          <ul className="mt-1 list-disc pl-5">{a.gaps.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
      ) : <p role="status" className="rounded-2xl bg-success/20 px-4 py-3 text-sm font-medium">Every CLO is taught, assessed and mapped.</p>}

      {a.clos.length > 0 && (
        <div>
          <h3 className="font-semibold">CLO coverage and assessment</h3>
          <Table head={['CLO', 'Taught in', 'Assessed by', 'Weight', 'POs / PSOs']} rows={a.clos.map((c) => [c.id, [
            <span title={c.text} className="font-semibold">{c.code}</span>,
            c.units.length ? c.units.map((u) => u.label).join(', ') : missing('Not mapped'),
            c.assessed.length ? c.assessed.map((x) => x.name).join(', ') : missing('Not assessed'),
            c.weight ? `${c.weight}%` : '-',
            c.mapped.length ? c.mapped.map((t) => t.code).join(', ') : missing('Not mapped'),
          ]])} />
          <p className="mt-1 text-xs text-night/50">A component’s weight is shared equally between the CLOs it assesses.</p>
        </div>
      )}

      {a.targets.length > 0 && (
        <div>
          <h3 className="font-semibold">PO and PSO coverage</h3>
          <Table head={['Outcome', 'Supported by', 'Average strength']} rows={a.targets.map((t) => [t.id, [
            <span title={t.text} className="font-semibold">{t.code}</span>,
            t.by.length ? t.by.map((x) => `${x.code} (${x.level})`).join(', ') : <span className="text-night/45">No CLO</span>,
            t.by.length ? `${t.average} of 3` : '-',
          ]])} />
          {a.unused.length > 0 && <p className={note}>A course need not support every outcome. Check that the unmapped ones are intended.</p>}
        </div>
      )}

      <Button variant="light" onClick={() => download(`${cls.code || 'Course'} curriculum report.docx`, obeReportBlob(cls, d, state))}><Download size={15} aria-hidden /> Download curriculum report (Word)</Button>
    </div>
  )
}
