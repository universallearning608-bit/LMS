/* Quizzes, coding assignments and projects, per module and for the whole course. */
import { ArrowLeft, Library, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, ring } from '../../../../components/portal/ui'
import { newQuestion } from '../../../../assessments/model'
import { ASSESSMENT_TYPES, assessmentProblem, assessmentsFor, newAssessment, totalMarks, uid } from '../../../../courses/model'
import { confirm, toast } from '../../services/notify'
import { update, useData } from '../../services/teacherApi'
import BankPicker from '../assess/BankPicker'
import QuestionEditor from '../assess/QuestionEditor'
import { Chip, field, link, note } from '../kit'
import { Add, Area, Label, Remove } from '../content/parts'

export default function AssessmentStep({ content, set }) {
  const [editing, setEditing] = useState('')
  const open = content.assessments.find((a) => a.id === editing)
  if (open) return <Editor key={open.id} content={content} a={open} change={(patch) => set((c) => { c.assessments = c.assessments.map((x) => (x.id === open.id ? { ...x, ...patch } : x)) })} close={() => setEditing('')} />

  const add = (type, moduleId) => {
    const fresh = newAssessment(type, moduleId)
    if (type === 'quiz') fresh.questions = [newQuestion()]
    set((c) => { c.assessments.push(fresh) })
    setEditing(fresh.id)
  }
  const groups = [...content.modules.map((m, i) => [m.id, `Module ${i + 1}: ${m.title || 'Untitled'}`]), ['', 'Final course assessment']]

  return (
    <div className="space-y-3">
      <p className={note}>Assessments are optional. Those in a module appear after its lessons.</p>
      {groups.map(([id, title]) => (
        <Card key={id || 'final'} className="space-y-2">
          <h3 className="font-display text-base font-semibold">{title}</h3>
          {assessmentsFor(content, id).map((a) => (
            <div key={a.id} className="flex items-center gap-2 rounded-2xl border border-night/10 px-3 py-2">
              <button type="button" onClick={() => setEditing(a.id)} className={`min-w-0 flex-1 text-left ${ring}`}>
                <span className="block truncate text-sm font-medium">{a.title || 'Untitled'}</span>
                <span className="text-xs text-night/50">{ASSESSMENT_TYPES[a.type]}, {totalMarks(a)} marks, pass {a.pass}%</span>
              </button>
              {assessmentProblem(a) && <Chip tone="warn">Incomplete</Chip>}
              <button type="button" aria-label={`Edit ${a.title || 'assessment'}`} onClick={() => setEditing(a.id)} className={`grid size-9 place-items-center rounded-full hover:bg-night/6 ${ring}`}><Pencil size={14} /></button>
              <Remove label="Delete assessment" onClick={async () => { if (await confirm('Delete this assessment?', a.title, 'Delete')) set((c) => { c.assessments = c.assessments.filter((x) => x.id !== a.id) }) }} />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">{Object.entries(ASSESSMENT_TYPES).map(([type, label]) => <Button key={type} variant="light" onClick={() => add(type, id)}><Plus size={14} aria-hidden /> {label}</Button>)}</div>
        </Card>
      ))}
    </div>
  )
}

function Editor({ content, a, change, close }) {
  const { bank } = useData()
  const [picking, setPicking] = useState(false)
  const questions = (list) => change({ questions: list })
  const toBank = (q) => {
    const type = q.type === 'short' || q.type === 'long' ? 'written' : q.type
    update((s) => { s.bank = [{ id: uid(), subject: content.title || 'Independent course', topic: a.title || 'Course question', level: 'Medium', type, text: q.text, marks: q.marks, options: q.options, answer: q.answer }, ...s.bank] })
    toast('Saved to your question bank')
  }
  const problem = assessmentProblem(a)
  const number = (key) => (e) => change({ [key]: Math.max(0, Number(e.target.value)) })

  return (
    <div className="space-y-3">
      <button type="button" onClick={close} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Back to assessments</button>
      <Card className="space-y-4">
        <h3 className="font-display text-base font-semibold">{ASSESSMENT_TYPES[a.type]}</h3>
        <Label text="Title"><input value={a.title} onChange={(e) => change({ title: e.target.value })} className={field} /></Label>
        <div className="grid gap-4 sm:grid-cols-3">
          <Label text="Passing mark (%)"><input type="number" min={1} max={100} value={a.pass} onChange={number('pass')} className={field} /></Label>
          <Label text="Attempts allowed" hint="0 means unlimited"><input type="number" min={0} max={20} value={a.attempts} onChange={number('attempts')} className={field} /></Label>
          {a.type !== 'quiz' && <Label text="Marks"><input type="number" min={1} value={a.marks} onChange={number('marks')} className={field} /></Label>}
        </div>
        <Label text={a.type === 'quiz' ? 'Instructions (optional)' : 'The task'}><Area rows={4} value={a.instructions} onChange={(e) => change({ instructions: e.target.value })} /></Label>
        <p className={note}>{a.type === 'coding' ? 'Marked automatically from the test cases (JavaScript).' : a.type === 'project' ? 'You mark submissions under Manage, in Marking.' : 'Multiple choice, true or false and blanks mark themselves. Written answers wait for you.'}</p>
      </Card>

      {a.type === 'coding' && (
        <Card className="space-y-3">
          <Label text="Starter code"><Area rows={6} spellCheck={false} value={a.starter} onChange={(e) => change({ starter: e.target.value })} className="font-mono" /></Label>
          <p className="text-sm font-medium">Test cases</p>
          {a.tests.map((t, i) => (
            <div key={t.id} className="flex gap-2">
              {[['call', 'Call, e.g. add(2, 3)'], ['expect', 'Expected, e.g. 5']].map(([k, label]) => <input key={k} aria-label={`${label}, test ${i + 1}`} placeholder={label} value={t[k]} onChange={(e) => change({ tests: a.tests.map((x) => (x.id === t.id ? { ...x, [k]: e.target.value } : x)) })} className={`${field} !mt-0 min-w-0 font-mono`} />)}
              <Remove label={`Remove test ${i + 1}`} disabled={a.tests.length === 1} onClick={() => change({ tests: a.tests.filter((x) => x.id !== t.id) })} />
            </div>
          ))}
          <Add onClick={() => change({ tests: [...a.tests, { id: uid(), call: '', expect: '' }] })}>Add test case</Add>
        </Card>
      )}

      {a.type === 'quiz' && (
        <>
          {a.questions.map((q, i) => (
            <QuestionEditor key={q.id} q={q} n={i + 1} count={a.questions.length} kind="Exam" inBank={bank.some((b) => b.text === q.text)}
              change={(patch) => questions(a.questions.map((x) => (x.id === q.id ? { ...x, ...patch } : x)))}
              move={(by) => { const list = [...a.questions]; [list[i], list[i + by]] = [list[i + by], list[i]]; questions(list) }}
              duplicate={() => questions(a.questions.toSpliced(i + 1, 0, { ...q, id: uid() }))}
              remove={() => questions(a.questions.filter((x) => x.id !== q.id))} toBank={() => toBank(q)} />
          ))}
          {picking && <BankPicker cls={{ subject: '' }} bank={bank} kind="Exam" have={a.questions} onClose={() => setPicking(false)} onAdd={(list) => { questions([...a.questions.filter((q) => q.text.trim()), ...list]); setPicking(false) }} />}
          <div className="flex flex-wrap gap-2">
            <Add onClick={() => questions([...a.questions, newQuestion()])}>Add question</Add>
            <Button variant="light" onClick={() => setPicking(true)}><Library size={14} aria-hidden /> From question bank</Button>
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center gap-3"><Button onClick={close}>Done</Button>{problem && <p role="status" className={note}>Still needed: {problem}</p>}</div>
    </div>
  )
}
