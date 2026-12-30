import { useState } from 'react'
import { Button, Card } from '../../../../components/portal/ui'
import { TYPE_NAMES, newQuestion } from '../../../../assessments/model'
import { field, link, note } from '../kit'

export default function BankPicker({ cls, bank, kind, have, onAdd, onClose }) {
  const [chosen, setChosen] = useState(() => new Set())
  const [search, setSearch] = useState('')
  const [all, setAll] = useState(false)
  const fits = (q) => (kind === 'Quiz' ? q.type === 'mcq' : true)
  const list = bank.filter((q) => fits(q) && (all || q.subject === cls.subject) && !have.some((h) => h.text === q.text) && `${q.text} ${q.topic}`.toLowerCase().includes(search.toLowerCase()))
  const flip = (id) => setChosen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const copy = (q) => {
    const type = q.type === 'written' ? (q.marks > 4 ? 'long' : 'short') : q.type
    const fresh = newQuestion(type)
    return { ...fresh, text: q.text, marks: q.marks, options: type === 'mcq' ? [0, 1, 2, 3].map((i) => q.options[i] ?? '') : fresh.options, answer: type === 'short' || type === 'long' ? '' : q.answer }
  }
  return (
    <Card className="space-y-3 !border-night/20">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="mr-auto font-display text-base font-semibold">Add from your question bank</h3>
        <input type="search" aria-label="Search the bank" placeholder="Search" value={search} onChange={(x) => setSearch(x.target.value)} className={`${field} !mt-0 !w-48`} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-night" checked={all} onChange={() => setAll(!all)} />All subjects</label>
      </div>
      <ul className="max-h-80 divide-y divide-night/8 overflow-y-auto">
        {list.map((q) => <li key={q.id}><label className="flex cursor-pointer gap-3 py-2.5 text-sm"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-night" checked={chosen.has(q.id)} onChange={() => flip(q.id)} /><span><span className="block">{q.text}</span><span className={note}>{q.subject}, {q.topic}, {TYPE_NAMES[q.type].toLowerCase()}, {q.marks} marks</span></span></label></li>)}
        {!list.length && <li className={`py-5 ${note}`}>No matching {kind === 'Quiz' ? 'multiple-choice ' : ''}questions for {all ? 'this search' : cls.subject}.</li>}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!chosen.size} onClick={() => onAdd(bank.filter((q) => chosen.has(q.id)).map(copy))}>Add {chosen.size || ''} selected</Button>
        <Button variant="light" onClick={onClose}>Cancel</Button>
        <a className={`ml-auto self-center ${link}`} href="/teacher/questions">Open question bank</a>
      </div>
    </Card>
  )
}
