/* Editors for video lessons, learning resources, interactive activities and discussions. */
import { useState } from 'react'
import { Card } from '../../../../components/portal/ui'
import { ACTIVITY_KINDS, PROMPT_KINDS, SIMULATIONS } from '../../../../content/model'
import { clock } from '../../../../content/Viewer'
import { uid } from '../../services/teacherApi'
import { field, link, note } from '../kit'
import { Add, Area, FileField, Label, Remove } from './parts'

const toText = (chapters) => chapters.map((c) => `${clock(c.at)} ${c.title}`).join('\n')
const stamp = /^\s*(?:(\d+):)?(\d{1,2}):([0-5]\d)\s+(.+)$/

export function VideoFields({ cls, item, set }) {
  const [text, setText] = useState(() => toText(item.chapters))
  const source = item.source ?? (item.url ? 'link' : 'file')
  const bad = text.split('\n').findIndex((l) => l.trim() && !stamp.test(l))
  const type = (value) => {
    setText(value)
    set({ chapters: value.split('\n').map((l) => l.match(stamp)).filter(Boolean).map(([, h = 0, m, s, title]) => ({ at: +h * 3600 + +m * 60 + +s, title: title.trim() })).sort((a, b) => a.at - b.at) })
  }
  return (
    <div className="space-y-3">
      <Card className="space-y-4">
        {source === 'link'
          ? <Label text="Video link" hint="YouTube links play inside the page."><input type="url" value={item.url} placeholder="https://" onChange={(e) => set({ url: e.target.value.trim(), sample: false })} className={field} /></Label>
          : <FileField cls={cls} item={item} set={(f) => set({ ...f, sample: false })} accept=".mp4,.webm,.mov" label="Recorded lecture" />}
        <button type="button" className={link} onClick={() => set(source === 'link' ? { source: 'file', url: '' } : { source: 'link', fileId: '', name: '', size: 0 })}>{source === 'link' ? 'Upload a recording instead' : 'Paste a link instead'}</button>
        <Label text="Description"><Area rows={3} value={item.description} onChange={(e) => set({ description: e.target.value })} /></Label>
      </Card>
      <Card className="space-y-4">
        <Label text="Chapters" hint="One per line: time, then title. For example 02:15 Insert at the head"><Area rows={5} value={text} onChange={(e) => type(e.target.value)} className="font-mono" /></Label>
        {bad >= 0 && <p className="text-xs font-medium text-[#a4452b]">Line {bad + 1} is skipped. Start it with a time such as 02:15.</p>}
        <Label text="Transcript"><Area rows={7} value={item.transcript} onChange={(e) => set({ transcript: e.target.value })} /></Label>
      </Card>
    </div>
  )
}

export function ResourceFields({ cls, item, set }) {
  return (
    <Card className="space-y-4">
      <fieldset className="flex gap-2">
        <legend className="mb-1.5 text-sm font-medium">What are you sharing?</legend>
        {[['file', 'A file'], ['link', 'A web link']].map(([v, t]) => <label key={v} className="cursor-pointer rounded-full border border-night/12 px-4 py-2 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink"><input type="radio" name="kind" className="sr-only" checked={item.kind === v} onChange={() => set({ kind: v })} />{t}</label>)}
      </fieldset>
      {item.kind === 'link'
        ? <Label text="Link"><input type="url" value={item.url} placeholder="https://" onChange={(e) => set({ url: e.target.value.trim() })} className={field} /></Label>
        : <FileField cls={cls} item={item} set={(f) => set({ ...f, ...(!item.title && f.name ? { title: f.name.replace(/\.[^.]+$/, '') } : {}) })} accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.zip,.h5p" label="PDF, slides, document, spreadsheet, paper or package" />}
      <Label text="About this resource (optional)"><Area rows={3} value={item.about ?? ''} onChange={(e) => set({ about: e.target.value })} /></Label>
    </Card>
  )
}

/* rows of two short inputs: flashcards, pairs and test cases */
function Rows({ list, keys, labels, onChange, add, min }) {
  return (
    <div className="space-y-2">
      {list.map((row, i) => (
        <div key={row.id} className="flex items-start gap-2">
          <span className="mt-3 w-5 text-xs text-night/45 tabular-nums">{i + 1}</span>
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            {keys.map((k, n) => <input key={k} aria-label={`${labels[n]} ${i + 1}`} placeholder={labels[n]} value={row[k]} onChange={(e) => onChange(list.map((r) => (r.id === row.id ? { ...r, [k]: e.target.value } : r)))} className={`${field} !mt-0`} />)}
          </div>
          <Remove label={`Remove row ${i + 1}`} disabled={list.length <= min} onClick={() => onChange(list.filter((r) => r.id !== row.id))} />
        </div>
      ))}
      <Add onClick={() => onChange([...list, { id: uid(), ...Object.fromEntries(keys.map((k) => [k, ''])) }])}>{add}</Add>
    </div>
  )
}

export function ActivityFields({ item, set }) {
  return (
    <Card className="space-y-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1.5 text-sm font-medium">Activity</legend>
        {Object.entries(ACTIVITY_KINDS).map(([v, t]) => <label key={v} className="cursor-pointer rounded-full border border-night/12 px-4 py-2 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink"><input type="radio" name="activity" className="sr-only" checked={item.kind === v} onChange={() => set({ kind: v })} />{t}</label>)}
      </fieldset>
      <Label text={item.kind === 'coding' ? 'Task' : 'Instructions (optional)'}><Area rows={3} value={item.instructions} onChange={(e) => set({ instructions: e.target.value })} /></Label>
      {item.kind === 'flashcards' && <Rows list={item.cards} keys={['front', 'back']} labels={['Front', 'Back']} min={1} add="Add card" onChange={(cards) => set({ cards })} />}
      {item.kind === 'matching' && <Rows list={item.pairs} keys={['left', 'right']} labels={['Item', 'Matches']} min={2} add="Add pair" onChange={(pairs) => set({ pairs })} />}
      {item.kind === 'coding' && <>
        <Label text="Starter code (JavaScript)"><Area rows={6} spellCheck={false} value={item.starter} onChange={(e) => set({ starter: e.target.value })} className="font-mono" /></Label>
        <div><p className="mb-1.5 text-sm font-medium">Test cases</p><Rows list={item.tests} keys={['call', 'expect']} labels={['Call, e.g. add(2, 3)', 'Expected, e.g. 5']} min={1} add="Add test case" onChange={(tests) => set({ tests })} /></div>
      </>}
      {item.kind === 'simulation' && <Label text="Simulation"><select value={item.sim} onChange={(e) => set({ sim: e.target.value })} className={field}>{Object.entries(SIMULATIONS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Label>}
    </Card>
  )
}

export function DiscussionFields({ item, set }) {
  return (
    <Card className="space-y-4">
      <Label text="Kind"><select value={item.kind} onChange={(e) => set({ kind: e.target.value })} className={field}>{Object.entries(PROMPT_KINDS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Label>
      <Label text={item.kind === 'question' ? 'What should students ask about?' : 'Prompt'}><Area rows={5} value={item.prompt} onChange={(e) => set({ prompt: e.target.value })} /></Label>
      <p className={note}>Replies appear under Engagement. {item.kind === 'reflection' ? 'Classmates cannot see reflections.' : 'Classmates can read each other’s replies.'}</p>
    </Card>
  )
}
