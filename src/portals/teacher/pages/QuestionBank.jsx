import { confirm } from '../services/notify'
import { Download, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card } from '../../../components/portal/ui'
import { Bar, Chip, Empty, FormDrawer, field, link, note } from '../components/kit'
import { download, xlsx } from '../lib/office'
import { toast } from '../services/notify'
import { uid, update, useData } from '../services/teacherApi'

const letters = ['A', 'B', 'C', 'D']
const typeName = { mcq: 'Multiple choice', tf: 'True or false', blank: 'Fill in the blank', written: 'Descriptive' }
const mcqOnly = (v, all) => all.type === 'mcq' && !v.trim() && 'This is needed for a multiple-choice question.'

export const questionFields = [
  { name: 'subject', label: 'Subject', required: true }, { name: 'topic', label: 'Topic', required: true },
  { name: 'type', label: 'Type', type: 'select', options: Object.entries(typeName) },
  { name: 'level', label: 'Level', type: 'select', options: [['Easy', 'Easy'], ['Medium', 'Medium'], ['Hard', 'Hard']] },
  { name: 'marks', label: 'Marks', type: 'number', min: 1, max: 100, required: true },
  { name: 'text', label: 'Question', type: 'textarea', required: true },
  { name: 'a', label: 'Option A (multiple choice)', check: mcqOnly }, { name: 'b', label: 'Option B', check: mcqOnly }, { name: 'c', label: 'Option C' }, { name: 'd', label: 'Option D' },
  { name: 'answer', label: 'Correct option (multiple choice)', type: 'select', options: letters.map((l) => [l, l]), check: (v, all) => all.type === 'mcq' && !all[v.toLowerCase()].trim() && 'That option is empty.' },
  { name: 'truth', label: 'Correct answer (true or false)', type: 'select', options: [['0', 'True'], ['1', 'False']] },
  { name: 'accept', label: 'Accepted answers (fill in the blank)', hint: 'Separate alternatives with |', check: (v, all) => all.type === 'blank' && !v.trim() && 'This is needed for a fill-in-the-blank question.' },
]

export function toQuestion({ a, b, c, d, answer, truth, accept, ...v }, id) {
  const options = v.type === 'mcq' ? [a, b, c, d].filter(Boolean) : v.type === 'tf' ? ['True', 'False'] : []
  return { ...v, id, options, answer: v.type === 'mcq' ? options.indexOf([a, b, c, d][letters.indexOf(answer)]) : v.type === 'tf' ? Number(truth) : v.type === 'blank' ? accept : null }
}

export default function QuestionBank() {
  const { bank } = useData()
  const [editing, setEditing] = useState(null)
  const [subject, setSubject] = useState('')
  const [search, setSearch] = useState('')
  const subjects = [...new Set(bank.map((q) => q.subject))]
  const shown = bank.filter((q) => (!subject || q.subject === subject) && `${q.text} ${q.topic}`.toLowerCase().includes(search.toLowerCase()))

  const save = (v) => {
    const q = toQuestion(v, editing.id ?? uid())
    update((s) => { s.bank = editing.id ? s.bank.map((x) => (x.id === q.id ? q : x)) : [q, ...s.bank] })
    toast('Question saved')
  }

  return (
    <>
      <Bar>
        <input aria-label="Search questions" placeholder="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} className={`${field} !mt-0 max-w-56`} />
        <select aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className={`${field} !mt-0 mr-auto max-w-56`}><option value="">All subjects</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select>
        <Button variant="light" onClick={() => download('Question bank.xlsx', xlsx([['Subject', 'Topic', 'Type', 'Level', 'Marks', 'Question', 'A', 'B', 'C', 'D', 'Answer'], ...shown.map((q) => [q.subject, q.topic, typeName[q.type], q.level, q.marks, q.text, ...[0, 1, 2, 3].map((i) => q.options[i] ?? ''), q.type === 'written' ? '' : q.type === 'blank' ? q.answer : q.options[q.answer]])]))}><Download size={15} aria-hidden /> Excel</Button>
        <Button onClick={() => setEditing({})}><Plus size={16} aria-hidden /> Add question</Button>
      </Bar>
      <ul className="space-y-3">
        {shown.map((q) => (
          <li key={q.id}>
            <Card>
              <div className="flex flex-wrap gap-1.5"><Chip>{q.subject}</Chip><Chip>{q.topic}</Chip><Chip>{typeName[q.type]}</Chip><Chip>{q.level}</Chip><Chip>{q.marks} marks</Chip></div>
              <p className="mt-3 text-sm font-semibold">{q.text}</p>
              {q.type === 'blank' && <p className={`mt-2 ${note}`}>Accepted: {q.answer}</p>}
              {q.options.length > 0 && <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{q.options.map((o, i) => <li key={i} className={i === q.answer ? 'font-semibold' : note}>{letters[i]}. {o}{i === q.answer && ' (correct)'}</li>)}</ol>}
              <div className="mt-3 flex gap-4">
                <button type="button" className={link} onClick={() => setEditing(q)}>Edit</button>
                <button type="button" className={link} onClick={async () => await confirm('Delete this question from the bank? Exams already made keep their copy.') && update((s) => { s.bank = s.bank.filter((x) => x.id !== q.id) })}>Delete</button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {!shown.length && <Empty>No questions found.</Empty>}
      {editing && (
        <FormDrawer title={editing.id ? 'Edit question' : 'Add question'} onClose={() => setEditing(null)} onSubmit={save} fields={questionFields}
          initial={{ ...editing, a: editing.options?.[0], b: editing.options?.[1], c: editing.options?.[2], d: editing.options?.[3], answer: letters[editing.answer ?? 0], truth: String(editing.answer ?? 0), accept: editing.type === 'blank' ? editing.answer : '', marks: editing.marks ?? 2 }} />
      )}
    </>
  )
}
