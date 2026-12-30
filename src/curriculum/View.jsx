/* Read-only curriculum, used by the teacher (review, history) and by students. */
import { Download } from 'lucide-react'
import { Button, Card, Heading } from '../components/portal/ui'
import { download } from '../portals/teacher/lib/office'
import Documents from './Documents'
import Matrix from './Matrix'
import { cleanDoc, syllabusBlob } from './model'
import { cloCode, targetsOf } from './obe'

const Numbered = ({ title, items }) => items.length > 0 && (
  <Card>
    <Heading>{title}</Heading>
    <ol className="list-decimal space-y-1.5 pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ol>
  </Card>
)

const Grid = ({ title, head, rows }) => rows.length > 0 && (
  <Card>
    <Heading>{title}</Heading>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] text-left text-sm">
        <thead><tr className="border-b border-night/8 text-night/50">{head.map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-night/6">{rows.map(([key, cells]) => <tr key={key}>{cells.map((c, i) => <td key={i} className="py-2 pr-4 align-top">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </Card>
)

/* work(unit) may return extra content to show under a unit; fileStatus(file) says who can see a document */
export default function CurriculumView({ cls, doc, work, fileStatus }) {
  const d = cleanDoc(doc)
  const unit = (id) => d.units.find((u) => u.id === id)?.title ?? '-'
  const clos = d.clos.map((c, i) => ({ ...c, code: cloCode(i) }))
  const targets = targetsOf(d, cls.programme)
  const codes = (ids) => clos.filter((c) => ids?.includes(c.id)).map((c) => c.code)
  const Tags = ({ ids }) => codes(ids).map((code) => <span key={code} title={clos.find((c) => c.code === code).text} className="ml-1.5 inline-block rounded-full bg-night/6 px-2 py-0.5 align-middle text-[11px] font-semibold">{code}</span>)
  const hasContent = d.objectives.length > 0 || d.units.length > 0 || clos.length > 0

  return (
    <div className="space-y-3">
      <Card>
        <Heading>Syllabus and documents</Heading>
        <Documents files={d.files} status={fileStatus} />
        {hasContent && <Button variant={d.files.length ? 'light' : 'dark'} className="mt-3" onClick={() => download(`${cls.code} syllabus.docx`, syllabusBlob(cls, d))}><Download size={15} aria-hidden /> Download syllabus (Word)</Button>}
        {d.files.length > 0 && !d.units.length && <p className="mt-2 text-sm text-night/55">The full course plan is in the attached documents.</p>}
      </Card>
      <Numbered title="Course objectives" items={d.objectives} />
      <Grid title="Course learning outcomes" head={['CLO', 'Outcome', 'Bloom level']} rows={clos.map((c) => [c.id, [
        <span className="font-semibold">{c.code}</span>,
        <span>{c.text}{c.measure && <span className="block text-night/55">Measured by: {c.measure}</span>}</span>,
        c.bloom,
      ]])} />
      {targets.length > 0 && clos.length > 0 && (
        <Card>
          <Heading>Programme outcomes mapping</Heading>
          <Matrix clos={clos} targets={targets} map={d.map} />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium">What each PO and PSO means</summary>
            <dl className="mt-2 space-y-1.5">{targets.map((t) => <div key={t.id} className="flex gap-3"><dt className="w-12 shrink-0 font-semibold">{t.code}</dt><dd className="text-night/70">{t.text}</dd></div>)}</dl>
          </details>
        </Card>
      )}
      {d.units.length > 0 && (
        <Card>
          <Heading>Units and topics</Heading>
          <div className="divide-y divide-night/8">
            {d.units.map((u, i) => (
              <details key={u.id} open={i === 0} className="py-2">
                <summary className="flex cursor-pointer items-baseline justify-between gap-3 py-1 text-sm font-semibold"><span>{u.title}<Tags ids={u.clos} /></span><span className="shrink-0 text-xs font-normal text-night/50">{u.topics.length} topic{u.topics.length === 1 ? '' : 's'}{u.hours ? `, ${u.hours} hours` : ''}</span></summary>
                <ul className="mt-2 space-y-2 text-sm">
                  {u.topics.map((t) => (
                    <li key={t.id}>
                      <span className="font-medium">{t.title}</span><Tags ids={t.clos} />
                      {t.subtopics.length > 0 && <ul className="mt-0.5 list-disc pl-5 text-night/65">{t.subtopics.map((s, n) => <li key={n}>{s}<Tags ids={t.subClos?.[s]} /></li>)}</ul>}
                    </li>
                  ))}
                </ul>
                {work?.(u)}
              </details>
            ))}
          </div>
        </Card>
      )}
      <Grid title="Teaching plan" head={['Week', 'Unit', 'Topic', 'Method', 'Hours']} rows={d.plan.map((p) => [p.id, [p.week, unit(p.unitId), p.topic, p.method, p.hours || '-']])} />
      <Grid title="Assessment structure" head={['Component', 'Type', 'Weight', 'When', 'CLOs assessed']} rows={d.assessments.map((a) => [a.id, [a.name, a.type, a.weight === '' ? '-' : `${a.weight}%`, a.when || '-', codes(a.clos).join(', ') || '-']])} />
    </div>
  )
}
