/* The published curriculum of one class, laid out as a course handbook: contents and documents at the
   side, then one continuous page. A curriculum that is only an uploaded document is shown as that document. */
import { ChevronDown, Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fileBlob } from '../../../../assignments/model'
import Documents from '../../../../curriculum/Documents'
import Matrix from '../../../../curriculum/Matrix'
import { cleanDoc, syllabusBlob } from '../../../../curriculum/model'
import { cloCode, targetsOf } from '../../../../curriculum/obe'
import { sampleBlob } from '../../../../curriculum/sample'
import { roomOf, scheduleText } from '../../../teacher/lib/classes'
import { niceDate } from '../../../teacher/lib/grades'
import { download } from '../../../teacher/lib/office'
import { classLink } from '../../services/learning'
import { Button, ring } from '../ui'

const Table = ({ head, rows }) => (
  <div className="overflow-x-auto rounded-2xl border border-night/10">
    <table className="w-full min-w-[30rem] text-left text-sm">
      <thead className="bg-night/4 text-xs text-night/55"><tr>{head.map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-night/6">{rows.map(([key, cells]) => <tr key={key}>{cells.map((c, i) => <td key={i} className="px-3 py-2.5 align-top">{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
)

export default function Syllabus({ entry }) {
  const { cls, doc } = entry
  if (!doc) return <p className="rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55">Your educator has not published the curriculum yet. It appears here as soon as they do.</p>
  const d = cleanDoc(doc)
  const clos = d.clos.map((c, i) => ({ ...c, code: cloCode(i) }))
  const targets = targetsOf(d, cls.programme)
  const codes = (ids) => clos.filter((c) => ids?.includes(c.id))
  const Tags = ({ ids }) => codes(ids).map((c) => <span key={c.id} title={c.text} className="ml-1.5 inline-block rounded-md border border-night/12 px-1.5 align-middle text-[10px] font-bold text-night/60">{c.code}</span>)
  const unitName = (id) => d.units.find((u) => u.id === id)?.title ?? '-'
  const hasContent = d.objectives.length > 0 || d.units.length > 0 || clos.length > 0
  const pdf = d.files.find((f) => /\.pdf$/i.test(f.name))
  const hours = d.units.reduce((n, u) => n + (Number(u.hours) || 0), 0)
  const schedule = scheduleText(cls)

  const sections = [
    d.objectives.length > 0 && ['objectives', 'Course objectives', (
      <ol className="space-y-3">{d.objectives.map((o, i) => <li key={i} className="flex gap-4 text-sm"><span className="font-display text-2xl leading-none font-bold text-night/20 tabular-nums">{i + 1}</span><span className="pt-0.5">{o}</span></li>)}</ol>
    )],
    clos.length > 0 && ['outcomes', 'Learning outcomes', (
      <ul className="divide-y divide-night/8">
        {clos.map((c) => (
          <li key={c.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 py-3 first:pt-0">
            <span className="rounded-md bg-night px-1.5 py-0.5 text-[11px] font-bold text-mint">{c.code}</span>
            <span className="min-w-0 flex-1 basis-56 text-sm">{c.text}{c.measure && <span className="block text-xs text-night/55">Measured by: {c.measure}</span>}</span>
            <span className="rounded-full bg-night/6 px-2.5 py-0.5 text-xs font-medium">{c.bloom}</span>
          </li>
        ))}
      </ul>
    )],
    d.units.length > 0 && ['units', 'Units and topics', (
      <div className="space-y-2.5">
        {d.units.map((u, i) => (
          <details key={u.id} open={i === 0} className="group rounded-2xl border border-night/10 open:bg-night/[0.02]">
            <summary className={`flex cursor-pointer list-none items-center gap-4 p-4 [&::-webkit-details-marker]:hidden ${ring}`}>
              <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-night font-display font-bold text-ink">{String(i + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{u.title}<Tags ids={u.clos} /></span><span className="block text-xs text-night/50">{u.topics.length} topic{u.topics.length === 1 ? '' : 's'}{u.hours ? `, ${u.hours} hours` : ''}</span></span>
              <ChevronDown size={17} aria-hidden className="shrink-0 text-night/40 transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-4">
              <ul className="grid gap-3 border-t border-night/8 pt-3 text-sm sm:grid-cols-2">
                {u.topics.map((t) => (
                  <li key={t.id}>
                    <span className="font-medium">{t.title}</span><Tags ids={t.clos} />
                    {t.subtopics.length > 0 && <ul className="mt-1 space-y-0.5 border-l-2 border-night/10 pl-3 text-night/65">{t.subtopics.map((s, n) => <li key={n}>{s}<Tags ids={t.subClos?.[s]} /></li>)}</ul>}
                  </li>
                ))}
              </ul>
              {cls.modules.some((m) => m.unit === u.title) && <a className={`mt-3 inline-block text-sm font-medium underline underline-offset-4 ${ring}`} href={classLink(cls, 'materials')}>Learning materials for this unit</a>}
            </div>
          </details>
        ))}
      </div>
    )],
    d.assessments.length > 0 && ['assessment', 'How you are assessed', (
      <ul className="space-y-4">
        {d.assessments.map((a) => (
          <li key={a.id}>
            <p className="flex items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{a.name}</span><span className="font-display text-lg font-bold tabular-nums">{a.weight === '' ? '-' : `${a.weight}%`}</span></p>
            <span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-night/8"><span className="block h-full rounded-full bg-night" style={{ width: `${Number(a.weight) || 0}%` }} /></span>
            <p className="mt-1 text-xs text-night/55">{[a.type, a.when, codes(a.clos).map((c) => c.code).join(', ')].filter(Boolean).join(' · ')}</p>
          </li>
        ))}
      </ul>
    )],
    d.plan.length > 0 && ['plan', 'Teaching plan', <Table head={['Week', 'Unit', 'Topic', 'Method', 'Hours']} rows={d.plan.map((p) => [p.id, [p.week, unitName(p.unitId), p.topic, p.method, p.hours || '-']])} />],
    targets.length > 0 && clos.length > 0 && ['mapping', 'Programme outcomes', (
      <>
        <Matrix clos={clos} targets={targets} map={d.map} />
        <details className="mt-3 text-sm">
          <summary className={`cursor-pointer font-medium ${ring}`}>What each PO and PSO means</summary>
          <dl className="mt-2 space-y-1.5">{targets.map((t) => <div key={t.id} className="flex gap-3"><dt className="w-12 shrink-0 font-semibold">{t.code}</dt><dd className="text-night/70">{t.text}</dd></div>)}</dl>
        </details>
      </>
    )],
  ].filter(Boolean)

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="space-y-4 lg:sticky lg:top-24">
        {sections.length > 1 && (
          <nav aria-label="Syllabus contents" className="rounded-3xl border border-night/8 bg-white p-3 max-lg:hidden">
            {sections.map(([id, name], i) => (
              <button key={id} type="button" onClick={() => document.getElementById(`syllabus-${id}`)?.scrollIntoView({ behavior: 'smooth' })} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-night/65 hover:bg-night/5 hover:text-night ${ring}`}><span className="w-4 text-xs font-bold text-night/30 tabular-nums">{i + 1}</span>{name}</button>
            ))}
          </nav>
        )}
        <section aria-label="Syllabus and documents" className="rounded-3xl border border-night/8 bg-white p-4">
          <h3 className="mb-2 font-display font-semibold tracking-tight">Syllabus and documents</h3>
          <Documents files={d.files} />
          {hasContent && <Button variant={d.files.length ? 'light' : 'dark'} className="mt-3 w-full" onClick={() => download(`${cls.code} syllabus.docx`, syllabusBlob(cls, d))}><Download size={15} aria-hidden /> Download as Word</Button>}
        </section>
      </aside>

      <article className="min-w-0 rounded-3xl border border-night/8 bg-white">
        <header className="border-b border-night/8 px-5 py-5 sm:px-8">
          <p className="text-xs font-semibold text-night/50">Course handbook, version {doc.version}, published {niceDate(doc.publishedAt.slice(0, 10))}</p>
          <h3 className="mt-1 font-display text-2xl font-bold tracking-tight">{cls.code} {cls.subject}</h3>
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
            {[d.units.length > 0 && ['Units', d.units.length], hours > 0 && ['Teaching hours', hours], clos.length > 0 && ['Outcomes', clos.length], schedule && ['Schedule', `${schedule}${roomOf(cls) ? `, ${roomOf(cls)}` : ''}`]].filter(Boolean).map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-xs text-night/50">{k}</dt><dd className="font-display text-lg font-semibold">{v}</dd></div>)}
          </dl>
        </header>
        {pdf && !d.units.length && <div className="p-3"><Pdf key={pdf.fileId} file={pdf} /></div>}
        {!hasContent && !pdf && <p className="px-5 py-6 text-sm text-night/55 sm:px-8">The full course plan is in the attached documents.</p>}
        {sections.map(([id, name, body]) => (
          <section key={id} id={`syllabus-${id}`} aria-label={name} className="scroll-mt-24 border-b border-night/8 px-5 py-6 last:border-b-0 sm:px-8">
            <h4 className="mb-4 font-display text-lg font-semibold tracking-tight">{name}</h4>
            {body}
          </section>
        ))}
      </article>
    </div>
  )
}

/* the uploaded PDF, on the page */
function Pdf({ file }) {
  const [url, setUrl] = useState('')
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    let made = ''
    let live = true
    Promise.resolve(fileBlob(file)).then((blob) => (file.sample != null ? sampleBlob(file, blob) : blob)).catch(() => null).then((blob) => {
      if (!live) return
      if (!blob) return setMissing(true)
      made = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      setUrl(made)
    })
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [file])
  if (missing) return <p className="p-3 text-sm text-night/55">{file.name} is not stored in this browser.</p>
  return url ? <iframe title={file.name} src={url} className="h-[70svh] w-full rounded-2xl border border-night/10 bg-white" /> : null
}
