/* The Question Repository. It is the Question bank of Quizzes and exams: one store, one screen. */
import { Archive, Copy, Download, Layers, MoreHorizontal, Plus, Share2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs, ring } from '../../../../components/portal/ui'
import { TYPE_NAMES, keyText } from '../../../../assessments/model'
import { BANK_TYPES, NO_FILTERS, dateText, filtered, isMine, sorted } from '../../../../contentbank/model'
import { me } from '../../services/contentBank'
import { download, xlsx } from '../../lib/office'
import { Chip, Empty, link, note } from '../kit'
import { Act, Filters, SelectionBar, Tick, accessText, useSelection } from './parts'

export default function Questions({ bank, actions, search }) {
  const [filters, setFilters] = useState({ ...NO_FILTERS, search })
  const [sort, setSort] = useState('newest')
  const [whose, setWhose] = useState('all')
  const [level, setLevel] = useState('')
  const selected = useSelection()
  const base = bank.questions.filter((q) => whose === 'all' || (whose === 'mine') === isMine(q, me))
  const list = sorted(filtered(base, filters).filter((q) => !level || q.level === level), sort)
  const picked = list.filter((q) => selected.has(q.id))
  const own = picked.every((q) => isMine(q, me))
  const excel = () => download('Question bank.xlsx', xlsx([['Subject', 'Topic', 'Type', 'Level', 'Marks', 'Question', 'Options', 'Answer', 'Explanation', 'Tags', 'Creator'],
    ...list.map((q) => [q.subject, q.topic, TYPE_NAMES[q.type], q.level, q.marks, q.text, (q.options ?? []).join(' | '), keyText(q), q.explanation ?? '', (q.tags ?? []).join(', '), q.ownerName])]))

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs label="Whose questions" value={whose} onChange={(v) => { setWhose(v); selected.clear() }} options={[['all', 'All'], ['mine', 'Mine'], ['shared', 'Shared with me']]} />
        <span className="ml-auto" />
        <Button variant="light" disabled={!list.length} onClick={excel}><Download size={15} aria-hidden /> Excel</Button>
        <Button onClick={() => actions.addQuestion()}><Plus size={16} aria-hidden /> Add question</Button>
      </div>
      <Filters all={base} value={filters} onChange={setFilters} types={[...BANK_TYPES, 'written'].filter((t) => base.some((q) => q.type === t)).map((t) => [t, TYPE_NAMES[t]])} sort={sort} onSort={setSort} search="Search questions">
        <select aria-label="Difficulty" value={level} onChange={(e) => setLevel(e.target.value)} className="h-11 rounded-2xl border border-night/12 bg-white px-4 text-sm"><option value="">Any difficulty</option>{['Easy', 'Medium', 'Hard'].map((l) => <option key={l}>{l}</option>)}</select>
      </Filters>

      <SelectionBar count={picked.length} clear={selected.clear}>
        <Act icon={Layers} onClick={() => actions.collect(picked.map((q) => ({ t: 'q', id: q.id })))}>Add to collection</Act>
        {own ? <>
          <Act icon={Share2} onClick={() => actions.share(picked, 'q')}>Share</Act>
          <Act icon={Archive} onClick={() => { actions.archive(picked, 'q'); selected.clear() }}>Archive</Act>
          <Act icon={Trash2} onClick={async () => await actions.destroy('q', picked) && selected.clear()}>Delete</Act>
        </> : <Act icon={Copy} onClick={() => { picked.forEach((q) => actions.copy(q, 'q')); selected.clear() }}>Copy to my questions</Act>}
      </SelectionBar>

      {list.length > 0 && (
        <Card className="!p-0">
          <label className="flex items-center gap-3 border-b border-night/8 px-4 py-2.5 text-xs text-night/55"><Tick label="Select all questions" checked={picked.length === list.length} onChange={() => selected.set(picked.length === list.length ? [] : list.map((q) => q.id))} />{list.length} question{list.length > 1 && 's'}</label>
          <ul className="divide-y divide-night/6">
            {list.map((q) => (
              <li key={q.id} className="flex items-start gap-3 px-4 py-3">
                <span className="pt-1"><Tick label={`Select question ${q.text}`} checked={selected.has(q.id)} onChange={() => selected.flip(q.id)} /></span>
                <button type="button" onClick={() => actions.open('q', q)} className={`min-w-0 flex-1 text-left ${ring}`}>
                  <span className="line-clamp-2 text-sm font-semibold">{q.text}</span>
                  <span className="mt-1 block text-xs text-night/55">{[TYPE_NAMES[q.type], q.subject, q.topic, q.level, `${q.marks} mark${q.marks > 1 ? 's' : ''}`, isMine(q, me) ? '' : q.ownerName].filter(Boolean).join(' · ')}</span>
                  <span className="block text-xs text-night/45">Added {dateText(q.created)}{q.uses ? `, used ${q.uses} time${q.uses > 1 ? 's' : ''}` : ''}{q.tags?.length ? ` · ${q.tags.join(', ')}` : ''}</span>
                </button>
                {q.access !== 'private' && isMine(q, me) && <span className="max-md:hidden"><Chip tone="good">Shared: {accessText(q)}</Chip></span>}
                <button type="button" aria-label={`Open question ${q.text}`} title="Preview and actions" onClick={() => actions.open('q', q)} className={`grid size-9 shrink-0 place-items-center rounded-full text-night/55 hover:bg-night/6 ${ring}`}><MoreHorizontal size={17} aria-hidden /></button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {!list.length && <Empty>{Object.values(filters).some(Boolean) || level ? 'No questions match these filters.' : 'No questions here yet.'} <button type="button" className={link} onClick={() => actions.addQuestion()}>Add a question</button></Empty>}
      <p className={`mt-3 ${note}`}>Examinations take their own copy of a question, so editing one here never changes a paper already set.</p>
    </div>
  )
}
