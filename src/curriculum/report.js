/* Word reports built from what the teacher entered. */
import { docx } from '../portals/teacher/lib/office'
import { cleanDoc } from './model'
import { STRENGTH, analyse, cloCode } from './obe'

const head = (text) => ({ text, bold: true })
const table = (title, rows) => (rows.length > 1 ? [head(title), { table: rows, header: true }] : [])
const intro = (cls) => [
  { title: `${cls.subject} (${cls.code})` },
  { text: `${cls.department}, ${cls.programme}. Academic year ${cls.academicYear}, ${cls.year}, semester ${cls.semester}, section ${cls.section}.` },
]

/* CLO by PO/PSO, split so that a page stays readable */
function matrix(d, a) {
  const out = []
  for (let at = 0; at < a.targets.length; at += 8) {
    const part = a.targets.slice(at, at + 8)
    out.push({ table: [['CLO', ...part.map((t) => t.code)], ...a.clos.map((c) => [c.code, ...part.map((t) => String(d.map[c.id]?.[t.id] ?? 0))])], header: true })
  }
  return out.length && a.clos.length ? [head('CLO to PO and PSO mapping (3 High, 2 Medium, 1 Low, 0 none)'), ...out] : []
}

/* what students and teachers both get */
function body(cls, d, a) {
  const list = (title, items) => (items.length ? [head(title), ...items.map((x, i) => ({ text: `${i + 1}. ${x}` }))] : [])
  const unit = (id) => d.units.find((u) => u.id === id)?.title ?? ''
  const codes = (ids) => d.clos.flatMap((c, i) => (ids?.includes(c.id) ? [cloCode(i)] : [])).join(', ')
  const tag = (ids) => (codes(ids) ? ` [${codes(ids)}]` : '')
  return [
    ...list('Course objectives', d.objectives),
    ...table('Course learning outcomes', [['CLO', 'Outcome', 'Measured by', 'Bloom level'], ...a.clos.map((c) => [c.code, c.text, c.measure || '-', c.bloom])]),
    ...table('Programme and programme specific outcomes', [['Code', 'Outcome'], ...a.targets.map((t) => [t.code, t.text])]),
    ...matrix(d, a),
    ...d.units.flatMap((u, i) => [
      head(`Unit ${i + 1}: ${u.title.replace(/^Unit \d+:\s*/i, '')}${u.hours ? ` (${u.hours} hours)` : ''}${tag(u.clos)}`),
      ...u.topics.map((t) => ({ text: `• ${t.title}${tag(t.clos)}${t.subtopics.length ? `: ${t.subtopics.map((s) => `${s}${tag(t.subClos?.[s])}`).join('; ')}` : ''}` })),
    ]),
    ...table('Teaching plan', [['Week', 'Unit', 'Topic', 'Method', 'Hours'], ...d.plan.map((p) => [String(p.week), unit(p.unitId), p.topic, p.method, String(p.hours)])]),
    ...table('Assessment structure', [['Component', 'Type', 'Weight %', 'When', 'CLOs assessed'], ...d.assessments.map((x) => [x.name, x.type, String(x.weight), x.when, codes(x.clos) || '-'])]),
    ...list('Attached documents', d.files.map((f) => `${f.name} (${f.category})`)),
  ]
}

export function syllabusBlob(cls, doc) {
  const d = cleanDoc(doc)
  return docx([...intro(cls), ...body(cls, d, analyse(d, cls.programme))])
}

/* the teacher's curriculum mapping report: coverage and gaps first, then the full curriculum */
export function obeReportBlob(cls, doc, state) {
  const d = cleanDoc(doc)
  const a = analyse(d, cls.programme)
  return docx([
    ...intro(cls),
    { text: `Curriculum mapping report. ${state}. Generated ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.` },
    head('Coverage'),
    { text: `CLOs taught in a unit: ${a.taught}%. CLOs assessed: ${a.assessed}%. CLOs mapped to a PO or PSO: ${a.aligned}%.` },
    ...table('CLO coverage', [['CLO', 'Units', 'Assessed by', 'Weight %', 'POs / PSOs'], ...a.clos.map((c) => [c.code, c.units.map((u) => u.label).join(', ') || 'Not mapped', c.assessed.map((x) => x.name).join(', ') || 'Not assessed', String(c.weight), c.mapped.map((t) => t.code).join(', ') || 'Not mapped'])]),
    ...table('PO and PSO coverage', [['Outcome', 'Supported by', `Average strength (${STRENGTH[1]} 1 to ${STRENGTH[3]} 3)`], ...a.targets.map((t) => [t.code, t.by.map((x) => `${x.code} (${x.level})`).join(', ') || 'No CLO', t.by.length ? String(t.average) : '-'])]),
    head('Gaps to close'),
    ...(a.gaps.length ? a.gaps.map((g) => ({ text: `• ${g}` })) : [{ text: 'None. Every CLO is taught, assessed and mapped.' }]),
    head('Curriculum'),
    ...body(cls, d, a),
  ])
}
