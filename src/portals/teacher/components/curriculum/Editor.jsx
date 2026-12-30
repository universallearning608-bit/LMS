/* Curriculum editor. It holds no data of its own: set(change) edits a copy of the doc.
   Each part folds away; OBE mapping sits beside the content it describes. */
import { ChevronDown } from 'lucide-react'
import { Button, Heading, ring } from '../../../../components/portal/ui'
import Documents from '../../../../curriculum/Documents'
import Matrix from '../../../../curriculum/Matrix'
import Summary from '../../../../curriculum/Summary'
import { ASSESSMENT_TYPES, METHODS, blankAssessment, blankTopic, blankUnit, blankWeek, cleanDoc, weightOf } from '../../../../curriculum/model'
import { BLOOM, analyse, blankClo, cloCode, institutionOutcomes, targetsOf, toggle } from '../../../../curriculum/obe'
import { uid, update, useData } from '../../services/teacherApi'
import { field, link, note } from '../kit'
import { Add, Area, Remove } from '../content/parts'

const small = `${field} !mt-0 !h-10`

/* a card that folds away; `status` stays readable while it is closed */
function Section({ title, status, warn, hint, open = false, children }) {
  return (
    <details open={open} className="group rounded-3xl border border-night/6 bg-white">
      <summary className={`flex cursor-pointer list-none items-center gap-3 rounded-3xl p-5 [&::-webkit-details-marker]:hidden ${ring}`}>
        <span className="min-w-0 flex-1 [&>div]:mb-0"><Heading>{title}</Heading></span>
        {status && <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${warn ? 'bg-warning/25' : 'bg-night/6'}`}>{status}</span>}
        <ChevronDown size={18} aria-hidden className="shrink-0 text-night/45 group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-5">
        {hint && <p className={`mb-3 ${note}`}>{hint}</p>}
        {children}
      </div>
    </details>
  )
}

/* CLO chips used to link a unit, topic, subtopic or assessment */
function CloTags({ clos, value = [], onChange, label }) {
  return (
    <div role="group" aria-label={`CLOs for ${label}`} className="flex flex-wrap gap-1">
      {clos.map((c) => <button key={c.id} type="button" title={c.text} aria-pressed={value.includes(c.id)} onClick={() => onChange(toggle(value, c.id))} className={`rounded-full border border-night/12 bg-white px-2.5 py-1 text-xs font-medium text-night/60 aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>{c.code}</button>)}
    </div>
  )
}

function Lines({ title, one, list, onChange }) {
  const filled = list.filter((x) => x.trim()).length
  return (
    <Section title={title} status={`${filled} added`} open>
      <div className="space-y-2">
        {list.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-sm text-night/45">{i + 1}.</span>
            <input aria-label={`${one} ${i + 1}`} value={v} onChange={(e) => onChange(list.map((x, n) => (n === i ? e.target.value : x)))} className={small} />
            <Remove label={`Remove ${one.toLowerCase()} ${i + 1}`} onClick={() => onChange(list.filter((_, n) => n !== i))} />
          </div>
        ))}
        <Add onClick={() => onChange([...list, ''])}>Add {one.toLowerCase()}</Add>
      </div>
    </Section>
  )
}

function Clos({ list, set }) {
  const edit = (id, patch) => set((d) => { Object.assign(d.clos.find((c) => c.id === id), patch) })
  return (
    <Section title="Course learning outcomes (CLOs)" status={`${list.filter((c) => c.text.trim()).length} added`} open hint="What a student can do by the end of the course. Start with an action verb, say how you will measure it, and pick the Bloom level that matches the verb.">
      <div className="space-y-2">
        {list.map((c, i) => (
          <div key={c.id} className="rounded-2xl bg-night/4 p-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-14 shrink-0 pl-1 text-sm font-semibold">{cloCode(i)}</span>
              <input aria-label={`${cloCode(i)} description`} placeholder="For example: Implement linked lists, trees and heaps" value={c.text} onChange={(e) => edit(c.id, { text: e.target.value })} className={`${small} min-w-48 flex-1`} />
              <select aria-label={`${cloCode(i)} Bloom level`} value={c.bloom} onChange={(e) => edit(c.id, { bloom: e.target.value })} className={`${small} !w-36`}>{BLOOM.map((b) => <option key={b}>{b}</option>)}</select>
              <Remove label={`Remove ${cloCode(i)}`} onClick={() => set((d) => { d.clos = d.clos.filter((x) => x.id !== c.id); delete d.map[c.id] })} />
            </div>
            <div className="mt-2"><input aria-label={`${cloCode(i)} measurable outcome`} placeholder="Measurable outcome, e.g. writes working code that passes the lab test cases" value={c.measure} onChange={(e) => edit(c.id, { measure: e.target.value })} className={small} /></div>
          </div>
        ))}
        <Add onClick={() => set((d) => { d.clos.push(blankClo()) })}>Add CLO</Add>
      </div>
    </Section>
  )
}

/* institution POs and PSOs come ticked; the teacher can untick them, add their own and keep those for other classes */
function Outcomes({ doc, set, programme }) {
  const institution = institutionOutcomes(programme)
  const saved = useData().sharedOutcomes?.[programme] ?? []
  const own = doc.own
  const offered = saved.filter((t) => !own.some((x) => x.id === t.id))
  const chosen = targetsOf(cleanDoc(doc), programme)
  const edit = (id, patch) => set((d) => { Object.assign(d.own.find((t) => t.id === id), patch) })
  const add = (kind) => set((d) => {
    const used = [...institution, ...d.own].filter((t) => t.kind === kind).map((t) => Number(t.code.replace(/\D/g, '')) || 0)
    d.own.push({ id: uid(), kind, code: `${kind.toUpperCase()}${Math.max(0, ...used) + 1}`, text: '' })
  })
  const keep = (t) => update((s) => {
    const all = ((s.sharedOutcomes ??= {})[programme] ??= [])
    s.sharedOutcomes[programme] = [...all.filter((x) => x.id !== t.id), { id: t.id, kind: t.kind, code: t.code.trim(), text: t.text.trim() }]
  })

  return (
    <Section title="Programme outcomes (PO and PSO)" status={`${chosen.length} selected`} warn={!chosen.length} hint={institution.length ? `Your institution’s outcomes for ${programme} are selected. Untick any that do not apply to this course.` : `Your institution has not set outcomes for ${programme} yet. Add your own below.`}>
      <div className="space-y-4">
        {[['po', 'Programme outcomes'], ['pso', 'Programme specific outcomes']].map(([kind, title]) => {
          const fixed = institution.filter((t) => t.kind === kind)
          const skipped = fixed.filter((t) => doc.skip.includes(t.id)).length
          return (
            <fieldset key={kind}>
              <legend className="text-sm font-semibold">{title}</legend>
              {fixed.length > 0 && <button type="button" className={link} onClick={() => set((d) => { const ids = fixed.map((t) => t.id); d.skip = skipped ? d.skip.filter((x) => !ids.includes(x)) : [...d.skip, ...ids] })}>{skipped ? 'Select all' : 'Clear all'}</button>}
              <div className="mt-1 space-y-1">
                {fixed.map((t) => (
                  <label key={t.id} className="flex cursor-pointer items-start gap-3 rounded-2xl px-2 py-1.5 text-sm hover:bg-night/4">
                    <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-night" checked={!doc.skip.includes(t.id)} onChange={() => set((d) => { d.skip = toggle(d.skip, t.id) })} />
                    <span className="w-12 shrink-0 font-semibold">{t.code}</span><span className="text-night/70">{t.text}</span>
                  </label>
                ))}
                {offered.filter((t) => t.kind === kind).map((t) => (
                  <label key={t.id} className="flex cursor-pointer items-start gap-3 rounded-2xl px-2 py-1.5 text-sm hover:bg-night/4">
                    <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-night" checked={false} onChange={() => set((d) => { d.own.push({ ...t }) })} />
                    <span className="w-12 shrink-0 font-semibold">{t.code}</span><span className="text-night/70">{t.text} <span className="text-xs text-night/45">Saved by you</span></span>
                  </label>
                ))}
                {own.filter((t) => t.kind === kind).map((t) => {
                  const kept = saved.some((x) => x.id === t.id && x.code === t.code.trim() && x.text === t.text.trim())
                  return (
                    <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-night/4 p-2">
                      <input aria-label={`${title} code`} value={t.code} onChange={(e) => edit(t.id, { code: e.target.value })} className={`${small} !w-24 shrink-0`} />
                      <input aria-label={`${t.code} description`} placeholder="Description" value={t.text} onChange={(e) => edit(t.id, { text: e.target.value })} className={`${small} min-w-48 flex-1`} />
                      {kept ? <span className="text-xs text-night/50">Saved for reuse</span> : <button type="button" className={`${link} disabled:opacity-35`} disabled={!t.code.trim() || !t.text.trim()} onClick={() => keep(t)}>Save for other classes</button>}
                      <Remove label={`Remove ${t.code}`} onClick={() => set((d) => { d.own = d.own.filter((x) => x.id !== t.id) })} />
                    </div>
                  )
                })}
                <Add onClick={() => add(kind)}>Add {kind.toUpperCase()}</Add>
              </div>
            </fieldset>
          )
        })}
      </div>
    </Section>
  )
}

export default function CurriculumEditor({ doc, set, cls, uploadFirst, fileStatus }) {
  const unitAt = (d, id) => d.units.find((u) => u.id === id)
  const row = (key, id, patch) => set((d) => { Object.assign(d[key].find((x) => x.id === id), patch) })
  const drop = (key, id) => set((d) => { d[key] = d[key].filter((x) => x.id !== id) })
  const weight = weightOf(doc)
  const clos = doc.clos.map((c, i) => ({ ...c, code: cloCode(i) })).filter((c) => c.text.trim())
  const targets = targetsOf(cleanDoc(doc), cls.programme)
  const report = analyse(cleanDoc(doc), cls.programme)
  const mapped = clos.filter((c) => targets.some((t) => doc.map[c.id]?.[t.id])).length
  const untaught = report.clos.filter((c) => !c.units.length)
  const tagged = (ids) => clos.filter((c) => ids?.includes(c.id)).map((c) => c.code).join(', ')

  const documents = (
    <Section title="Curriculum documents" status={`${doc.files.length} attached`} open={uploadFirst || doc.files.length > 0} hint="Published documents can be previewed and downloaded by students of this class. Their text is not read into the sections here, so add anything you want shown on screen.">
      <Documents files={doc.files} status={fileStatus} onChange={(files) => set((d) => { d.files = files })} />
    </Section>
  )

  return (
    <div className="space-y-3">
      {uploadFirst && documents}
      <Lines title="Course objectives" one="Objective" list={doc.objectives} onChange={(v) => set((d) => { d.objectives = v })} />
      {!uploadFirst && documents}
      <Clos list={doc.clos} set={set} />
      <Outcomes doc={doc} set={set} programme={cls.programme} />

      <Section title="CLO to PO and PSO mapping" status={clos.length ? `${mapped} of ${clos.length} CLOs mapped` : 'Needs CLOs'} warn={mapped < clos.length} hint="Choose how strongly each CLO contributes to each outcome.">
        {clos.length && targets.length
          ? <Matrix clos={clos} targets={targets} map={doc.map} onSet={(c, t, level) => set((d) => { d.map[c] ??= {}; if (level) d.map[c][t] = level; else delete d.map[c][t] })} />
          : <p className={note}>Add at least one CLO and select a PO or PSO first.</p>}
      </Section>

      <Section title="Units, topics and subtopics" status={untaught.length && doc.units.length ? `${untaught.length} CLO${untaught.length > 1 ? 's' : ''} not covered` : `${doc.units.length} unit${doc.units.length === 1 ? '' : 's'}`} warn={untaught.length > 0 && doc.units.length > 0} open hint={clos.length ? 'Tap the CLO codes to link a unit. Topics and subtopics can be linked one by one too.' : ''}>
        <div className="space-y-3">
          {untaught.length > 0 && doc.units.length > 0 && <p role="status" className="rounded-2xl bg-warning/15 px-4 py-2 text-sm">Not mapped to any unit: {untaught.map((c) => clos.find((x) => x.id === c.id)?.code).join(', ')}</p>}
          {doc.units.map((u, i) => (
            <fieldset key={u.id} className="rounded-2xl border border-night/10 p-3">
              <legend className="px-1 text-sm font-semibold">Unit {i + 1}</legend>
              <div className="flex gap-2">
                <input aria-label={`Unit ${i + 1} title`} placeholder="Unit title" value={u.title} onChange={(e) => row('units', u.id, { title: e.target.value })} className={`${small} min-w-0 flex-1`} />
                <input aria-label={`Unit ${i + 1} hours`} type="number" min="0" placeholder="Hours" value={u.hours} onChange={(e) => row('units', u.id, { hours: e.target.value })} className={`${small} !w-24 shrink-0`} />
                <Remove label={`Remove unit ${i + 1}`} onClick={() => set((d) => { d.units = d.units.filter((x) => x.id !== u.id); d.plan.forEach((p) => { if (p.unitId === u.id) p.unitId = '' }) })} />
              </div>
              {clos.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-night/55">
                  <span>Unit covers</span>
                  <CloTags clos={clos} value={u.clos} label={`unit ${i + 1}`} onChange={(ids) => row('units', u.id, { clos: ids })} />
                  {report.clos.length > 0 && <span className="ml-auto">All covered here: {report.clos.filter((c) => c.units.some((x) => x.id === u.id)).map((c) => clos.find((x) => x.id === c.id)?.code).join(', ') || 'none'}</span>}
                </div>
              )}
              <div className="mt-2 space-y-2">
                {u.topics.map((t, n) => (
                  <div key={t.id} className="grid gap-2 rounded-2xl bg-night/4 p-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input aria-label={`Unit ${i + 1} topic ${n + 1}`} placeholder="Topic" value={t.title} onChange={(e) => set((d) => { unitAt(d, u.id).topics[n].title = e.target.value })} className={small} />
                    <Area rows={2} aria-label={`Unit ${i + 1} topic ${n + 1} subtopics`} placeholder="Subtopics, one per line" value={t.subtopics.join('\n')} onChange={(e) => set((d) => {
                      const topic = unitAt(d, u.id).topics[n]
                      const next = e.target.value.split('\n')
                      /* a line edited in place keeps its CLOs */
                      if (next.length === topic.subtopics.length && topic.subClos) topic.subClos = Object.fromEntries(next.flatMap((line, k) => (topic.subClos[topic.subtopics[k]] ? [[line, topic.subClos[topic.subtopics[k]]]] : [])))
                      topic.subtopics = next
                    })} className="!mt-0" />
                    <Remove label={`Remove topic ${n + 1} of unit ${i + 1}`} onClick={() => set((d) => { unitAt(d, u.id).topics.splice(n, 1) })} />
                    {clos.length > 0 && (
                      <details className="text-xs sm:col-span-3">
                        <summary className={`cursor-pointer px-1 font-medium text-night/60 ${ring}`}>Link CLOs to this topic{tagged([...(t.clos ?? []), ...Object.values(t.subClos ?? {}).flat()]) && `: ${tagged([...(t.clos ?? []), ...Object.values(t.subClos ?? {}).flat()])}`}</summary>
                        <div className="mt-2 space-y-1.5 px-1">
                          <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{t.title || 'Whole topic'}</span><CloTags clos={clos} value={t.clos} label={t.title || `topic ${n + 1}`} onChange={(ids) => set((d) => { unitAt(d, u.id).topics[n].clos = ids })} /></div>
                          {[...new Set(t.subtopics.filter((x) => x.trim()))].map((sub) => <div key={sub} className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-night/10 pl-3"><span>{sub}</span><CloTags clos={clos} value={t.subClos?.[sub]} label={sub} onChange={(ids) => set((d) => { const topic = unitAt(d, u.id).topics[n]; topic.subClos = { ...topic.subClos, [sub]: ids } })} /></div>)}
                        </div>
                      </details>
                    )}
                  </div>
                ))}
                <Add onClick={() => set((d) => { unitAt(d, u.id).topics.push(blankTopic()) })}>Add topic</Add>
              </div>
            </fieldset>
          ))}
          <Button variant="light" onClick={() => set((d) => { d.units.push(blankUnit()) })}>Add unit</Button>
        </div>
      </Section>

      <Section title="Teaching plan" status={`${doc.plan.length} row${doc.plan.length === 1 ? '' : 's'}`}>
        <div className="space-y-2">
          {doc.plan.map((p, i) => (
            <div key={p.id} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[4.5rem_1fr_1.4fr_8rem_5rem_auto]">
              <input aria-label={`Plan row ${i + 1} week`} type="number" min="1" placeholder="Week" value={p.week} onChange={(e) => row('plan', p.id, { week: e.target.value })} className={small} />
              <select aria-label={`Plan row ${i + 1} unit`} value={p.unitId} onChange={(e) => row('plan', p.id, { unitId: e.target.value })} className={small}>
                <option value="">No unit</option>{doc.units.map((u, n) => <option key={u.id} value={u.id}>{u.title || `Unit ${n + 1}`}</option>)}
              </select>
              <input aria-label={`Plan row ${i + 1} topic`} placeholder="Topic or activity" value={p.topic} onChange={(e) => row('plan', p.id, { topic: e.target.value })} className={`${small} max-sm:col-span-2`} />
              <select aria-label={`Plan row ${i + 1} method`} value={p.method} onChange={(e) => row('plan', p.id, { method: e.target.value })} className={small}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
              <input aria-label={`Plan row ${i + 1} hours`} type="number" min="0" placeholder="Hours" value={p.hours} onChange={(e) => row('plan', p.id, { hours: e.target.value })} className={small} />
              <Remove label={`Remove plan row ${i + 1}`} onClick={() => drop('plan', p.id)} />
            </div>
          ))}
          <Add onClick={() => set((d) => { d.plan.push(blankWeek(d.plan.length + 1)) })}>Add week</Add>
        </div>
      </Section>

      <Section title="Assessment structure and CLOs" status={doc.assessments.length ? `Total ${weight}%` : 'None yet'} warn={doc.assessments.length > 0 && weight !== 100} open hint="Tap the CLO codes each test, quiz, assignment or examination assesses.">
        <div className="space-y-2">
          {doc.assessments.map((a, i) => (
            <div key={a.id} className="grid grid-cols-2 items-center gap-2 rounded-2xl bg-night/4 p-2 sm:grid-cols-[1.4fr_10rem_6rem_1fr_auto]">
              <input aria-label={`Assessment ${i + 1} name`} placeholder="Component" value={a.name} onChange={(e) => row('assessments', a.id, { name: e.target.value })} className={small} />
              <select aria-label={`Assessment ${i + 1} type`} value={a.type} onChange={(e) => row('assessments', a.id, { type: e.target.value })} className={small}>{ASSESSMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
              <input aria-label={`Assessment ${i + 1} weight`} type="number" min="0" max="100" placeholder="Weight %" value={a.weight} onChange={(e) => row('assessments', a.id, { weight: e.target.value })} className={small} />
              <input aria-label={`Assessment ${i + 1} timing`} placeholder="When, e.g. Week 8" value={a.when} onChange={(e) => row('assessments', a.id, { when: e.target.value })} className={small} />
              <Remove label={`Remove assessment ${i + 1}`} onClick={() => drop('assessments', a.id)} />
              {clos.length > 0 && <div className="col-span-2 flex flex-wrap items-center gap-2 px-1 text-xs text-night/55 sm:col-span-5"><span>Assesses</span><CloTags clos={clos} value={a.clos} label={a.name || `assessment ${i + 1}`} onChange={(ids) => row('assessments', a.id, { clos: ids })} /></div>}
            </div>
          ))}
          <Add onClick={() => set((d) => { d.assessments.push(blankAssessment()) })}>Add component</Add>
          {doc.assessments.length > 0 && <p className={note}>Total weight: {weight}%{weight !== 100 && ', needs to be 100% to publish'}</p>}
        </div>
      </Section>

      <Section title="OBE summary and report" status={report.gaps.length ? `${report.gaps.length} to review` : 'Complete'} warn={report.gaps.length > 0} hint="Gaps are reminders. They do not stop you publishing.">
        <Summary cls={cls} doc={doc} />
      </Section>
    </div>
  )
}
