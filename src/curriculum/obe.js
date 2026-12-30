/* Outcome-based education: Bloom levels, programme outcomes and the coverage checks behind the reports.
   A draft keeps only what the teacher chose (`skip` from the institution's list, plus `own` outcomes);
   publishing stores the resulting list in `targets`, so a published version never shifts under students. */
import { uid } from '../content/model'

export const BLOOM = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create']
export const STRENGTH = ['No mapping', 'Low', 'Medium', 'High']
export const DOC_CATEGORIES = ['Official syllabus', 'Curriculum document', 'CLO / PO / PSO framework', 'Outcome mapping matrix', 'Teaching plan', 'Assessment structure', 'Other']

/* Sample institution definitions. With a server, the admin maintains these. */
const list = (kind, prefix, texts) => texts.map((text, i) => ({ id: `${prefix}-${kind}${i + 1}`, kind, code: `${kind.toUpperCase()}${i + 1}`, text }))
const engineering = list('po', 'eng', [
  'Engineering knowledge: apply mathematics, science and computing fundamentals to engineering problems.',
  'Problem analysis: identify, formulate and analyse complex problems and reach supported conclusions.',
  'Design of solutions: design systems and components that meet stated needs, safety and society.',
  'Investigations: use research methods, experiments and data to reach valid conclusions.',
  'Modern tool usage: choose and apply current engineering and computing tools, knowing their limits.',
  'The engineer and society: judge the societal, legal and safety effects of engineering work.',
  'Environment and sustainability: weigh the environmental impact of engineering solutions.',
  'Ethics: follow professional ethics and the norms of engineering practice.',
  'Individual and team work: work well alone and as a member or leader of diverse teams.',
  'Communication: explain technical work clearly in writing, speech and presentation.',
  'Project management and finance: apply management and costing principles to projects.',
  'Life-long learning: keep learning independently as technology changes.',
])
const science = list('po', 'sci', [
  'Disciplinary knowledge: apply the core concepts of the discipline.',
  'Problem solving: analyse a problem and build a working solution.',
  'Communication: present ideas and results clearly.',
  'Teamwork and ethics: collaborate responsibly and honestly.',
  'Self-directed learning: learn new tools and ideas independently.',
])
const INSTITUTION = {
  'B.Tech CSE': [...engineering, ...list('pso', 'cse', ['Build software systems using sound data structures, algorithms and engineering practice.', 'Apply knowledge of systems, networks and databases to deploy reliable computing solutions.', 'Develop data-driven and intelligent applications for real problems.'])],
  'B.Tech IT': [...engineering, ...list('pso', 'it', ['Design and manage secure information systems for organisations.', 'Develop web, mobile and cloud applications to professional standards.'])],
  'M.Tech CSE': [...engineering, ...list('pso', 'mtech', ['Carry out independent research in an area of computer science.', 'Architect large computing systems and justify the design choices.'])],
  'B.Sc Computer Science': [...science, ...list('pso', 'bsc', ['Write correct, readable programs in more than one language.', 'Use databases, operating systems and networks to solve practical problems.'])],
}
export const institutionOutcomes = (programme) => INSTITUTION[programme] ?? []

/* the POs and PSOs that apply to a curriculum, POs first */
export function targetsOf(doc, programme) {
  const all = doc.targets ?? [...institutionOutcomes(programme).filter((t) => !doc.skip?.includes(t.id)), ...(doc.own ?? [])]
  return [...all.filter((t) => t.kind === 'po'), ...all.filter((t) => t.kind === 'pso')]
}

export const blankClo = () => ({ id: uid(), text: '', measure: '', bloom: 'Understand' })
export const cloCode = (i) => `CLO${i + 1}`

export const toggle = (ids = [], id) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])

/* every CLO id tagged anywhere inside a unit */
export const unitClos = (unit) => new Set([...(unit.clos ?? []), ...unit.topics.flatMap((t) => [...(t.clos ?? []), ...Object.values(t.subClos ?? {}).flat()])])

/* who covers what. `doc` should already be cleaned. */
export function analyse(doc, programme) {
  const targets = targetsOf(doc, programme)
  const strength = (cloId, targetId) => doc.map?.[cloId]?.[targetId] ?? 0
  const clos = doc.clos.map((c, i) => {
    const units = doc.units.flatMap((u, n) => (unitClos(u).has(c.id) ? [{ id: u.id, label: `Unit ${n + 1}`, title: u.title }] : []))
    const assessed = doc.assessments.filter((a) => a.clos?.includes(c.id))
    /* a component's weight is shared equally between the CLOs it assesses */
    const weight = assessed.reduce((n, a) => n + (Number(a.weight) || 0) / a.clos.filter((id) => doc.clos.some((x) => x.id === id)).length, 0)
    return { ...c, code: cloCode(i), units, assessed, weight: Math.round(weight * 10) / 10, mapped: targets.filter((t) => strength(c.id, t.id)) }
  })
  const outcomes = targets.map((t) => {
    const by = clos.filter((c) => strength(c.id, t.id)).map((c) => ({ code: c.code, level: strength(c.id, t.id) }))
    return { ...t, by, average: by.length ? Math.round((by.reduce((n, x) => n + x.level, 0) / by.length) * 10) / 10 : 0 }
  })
  const codes = (items) => items.map((x) => x.code).join(', ')
  const gaps = []
  if (!clos.length) gaps.push('No CLOs have been added yet.')
  if (!targets.length) gaps.push('No programme outcomes are selected.')
  const noUnit = clos.filter((c) => !c.units.length)
  if (noUnit.length) gaps.push(`${codes(noUnit)} not mapped to any teaching unit.`)
  const noTest = clos.filter((c) => !c.assessed.length)
  if (noTest.length) gaps.push(`${codes(noTest)} not assessed by any component.`)
  const noTarget = targets.length ? clos.filter((c) => !c.mapped.length) : []
  if (noTarget.length) gaps.push(`${codes(noTarget)} not mapped to any PO or PSO.`)
  const noMeasure = clos.filter((c) => !c.measure?.trim())
  if (noMeasure.length) gaps.push(`${codes(noMeasure)} without a measurable outcome.`)
  const bareUnits = clos.length ? doc.units.flatMap((u, i) => (unitClos(u).size ? [] : [`Unit ${i + 1}`])) : []
  if (bareUnits.length) gaps.push(`${bareUnits.join(', ')} not linked to any CLO.`)
  const bareTests = clos.length ? doc.assessments.filter((a) => !a.clos?.some((id) => doc.clos.some((c) => c.id === id))) : []
  if (bareTests.length) gaps.push(`${bareTests.map((a) => a.name).join(', ')}: no CLO selected.`)
  const share = (test) => (clos.length ? Math.round((clos.filter(test).length / clos.length) * 100) : 0)
  return {
    clos, targets: outcomes, gaps,
    taught: share((c) => c.units.length), assessed: share((c) => c.assessed.length), aligned: share((c) => c.mapped.length),
    unused: outcomes.filter((t) => !t.by.length),
  }
}
