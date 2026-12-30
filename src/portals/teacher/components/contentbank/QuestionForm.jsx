/* One question of the repository, with the same editor examinations use. */
import { useState } from 'react'
import { Button, Drawer } from '../../../../components/portal/ui'
import { questionProblem } from '../../../../assessments/model'
import { BANK_TYPES, LEVELS, newBankQuestion, sameQuestion, tagList } from '../../../../contentbank/model'
import { saveQuestion } from '../../services/contentBank'
import { toast } from '../../services/notify'
import QuestionEditor from '../assess/QuestionEditor'
import { field, note } from '../kit'

export default function QuestionForm({ question, mine, subjects, onClose }) {
  const [q, setQ] = useState(() => ({ ...newBankQuestion(), ...question }))
  const [tags, setTags] = useState((question?.tags ?? []).join(', '))
  const change = (patch) => setQ((x) => ({ ...x, ...patch }))
  const blocked = !q.subject.trim() ? 'Add a subject.' : !q.topic.trim() ? 'Add a topic.' : questionProblem(q) && `The question ${questionProblem(q)}`
  const twin = sameQuestion(q, mine)
  const save = () => {
    if (blocked) return
    saveQuestion({ ...q, subject: q.subject.trim(), topic: q.topic.trim(), tags: tagList(tags) }, question)
    toast('Question saved')
    onClose()
  }
  const label = 'block text-sm font-medium'
  return (
    <Drawer wide title={question ? 'Edit question' : 'Add question'} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={label}>Subject<input list="cb-subjects-q" value={q.subject} onChange={(e) => change({ subject: e.target.value })} className={field} /></label>
          <label className={label}>Topic<input value={q.topic} onChange={(e) => change({ topic: e.target.value })} className={field} /></label>
          <label className={label}>Difficulty<select value={q.level} onChange={(e) => change({ level: e.target.value })} className={field}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label className={`${label} sm:col-span-3`}>Tags, separated by commas<input value={tags} onChange={(e) => setTags(e.target.value)} className={field} /></label>
          <datalist id="cb-subjects-q">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
        <QuestionEditor q={q} n={1} count={1} kind="Exam" types={BANK_TYPES} change={change} bare />
        {twin && <p role="status" className="text-sm font-medium text-[#a4452b]">A question with the same wording is already in your repository ({twin.subject}, {twin.topic}).</p>}
        <div className="flex items-center gap-3"><Button disabled={Boolean(blocked)} onClick={save}>Save question</Button>{blocked && <p role="status" className={note}>{blocked}</p>}</div>
      </div>
    </Drawer>
  )
}
