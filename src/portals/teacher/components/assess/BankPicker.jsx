/* Questions for a paper, from the Content Bank's question repository (mine and those shared with me). */
import { useState } from 'react'
import { Button, Card } from '../../../../components/portal/ui'
import { KINDS, TYPE_NAMES } from '../../../../assessments/model'
import { BANK_TYPES, examType, isMine, matches, toExam } from '../../../../contentbank/model'
import { markUsed, me, useBank } from '../../services/contentBank'
import { field, link, note } from '../kit'

export default function BankPicker({ cls, kind, have, onAdd, onPool, onClose }) {
  const bank = useBank()
  const [chosen, setChosen] = useState(() => new Set())
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [from, setFrom] = useState('')
  const [draw, setDraw] = useState(2)
  const [all, setAll] = useState(!cls.subject)
  const fits = (q) => KINDS[kind].types.includes(examType(q))
  const collections = bank.collections.filter((c) => c.items.some((i) => i.t === 'q'))
  const collection = collections.find((c) => c.id === from)
  const usable = bank.questions.filter((q) => fits(q) && !have.some((h) => h.source === q.id || h.text === q.text))
  const list = usable.filter((q) => (collection ? collection.items.some((i) => i.id === q.id) : all || q.subject === cls.subject) && (!type || q.type === type) && matches(q, search))
  const flip = (id) => setChosen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const add = () => {
    const picked = usable.filter((q) => chosen.has(q.id))
    markUsed('q', picked.map((q) => q.id))
    onAdd(picked.map(toExam))
  }
  const asPool = () => {
    const picked = usable.filter((q) => chosen.has(q.id))
    markUsed('q', picked.map((q) => q.id))
    onPool(picked.map(toExam), collection?.title ?? picked[0].topic ?? 'Question pool', Math.min(draw, picked.length))
  }
  const pick = `${field} !mt-0 !w-auto max-w-full`
  return (
    <Card className="space-y-3 !border-night/20">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-display text-base font-semibold">Add from your question bank</h3>
        <input type="search" aria-label="Search the bank" placeholder="Search" value={search} onChange={(x) => setSearch(x.target.value)} className={`${field} !mt-0 !w-44`} />
        <select aria-label="Question type" value={type} onChange={(x) => setType(x.target.value)} className={pick}><option value="">All types</option>{[...BANK_TYPES, 'written'].filter((t) => usable.some((q) => q.type === t)).map((t) => <option key={t} value={t}>{TYPE_NAMES[t]}</option>)}</select>
        {collections.length > 0 && <select aria-label="From a collection" value={from} onChange={(x) => setFrom(x.target.value)} className={pick}><option value="">Whole bank</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-night" checked={all || Boolean(collection)} disabled={Boolean(collection)} onChange={() => setAll(!all)} />All subjects</label>
      </div>
      {list.length > 1 && <button type="button" className={link} onClick={() => setChosen(new Set([...chosen, ...list.map((q) => q.id)]))}>Select all {list.length} shown</button>}
      <ul className="max-h-80 divide-y divide-night/8 overflow-y-auto">
        {list.map((q) => <li key={q.id}><label className="flex cursor-pointer gap-3 py-2.5 text-sm"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-night" checked={chosen.has(q.id)} onChange={() => flip(q.id)} /><span><span className="block">{q.text}</span><span className={note}>{q.subject}, {q.topic}, {TYPE_NAMES[q.type].toLowerCase()}, {q.marks} marks{isMine(q, me) ? '' : `, ${q.ownerName}`}</span></span></label></li>)}
        {!list.length && <li className={`py-5 ${note}`}>No matching {kind === 'Quiz' ? 'multiple-choice ' : ''}questions for {collection ? 'this collection' : all ? 'this search' : cls.subject}.</li>}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!chosen.size} onClick={add}>Add {chosen.size || ''} selected</Button>
        <Button variant="light" disabled={chosen.size < 2} onClick={asPool}>Add as random pool</Button>
        <label className="flex items-center gap-2 text-sm">Draw per student <input type="number" min={1} value={draw} onChange={(x) => setDraw(Math.max(1, +x.target.value))} className={`${field} !mt-0 !w-20`} /></label>
        <Button variant="light" onClick={onClose}>Cancel</Button>
        <a className={`ml-auto self-center ${link}`} href="/teacher/questions">Open question bank</a>
      </div>
    </Card>
  )
}
