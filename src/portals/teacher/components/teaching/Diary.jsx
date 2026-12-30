/* Sessions waiting to be written up, then everything recorded so far. */
import { useState } from 'react'
import { Button, Card, Heading, ring } from '../../../../components/portal/ui'
import { byTime, diary, entryFor, lessonFor, timed } from '../../../../teaching/model'
import { niceDate, today } from '../../lib/grades'
import { updateClass } from '../../services/teacherApi'
import { Chip, Empty, Search, link, note } from '../kit'
import { shift } from '../sessionForm'
import DiaryForm from './DiaryForm'
import EntryDetails, { details } from './EntryDetails'
import { when } from './PlanForm'

export default function Diary({ cls, session, done }) {
  const [writing, setWriting] = useState(() => (cls.sessions.some((s) => s.id === session && s.date <= today() && s.status !== 'cancelled') ? session : ''))
  const [older, setOlder] = useState(false)
  const [query, setQuery] = useState('')
  const archived = cls.status === 'archived'
  const waiting = cls.sessions.filter((s) => s.status !== 'cancelled' && s.date <= today() && !entryFor(cls, s.id)).sort((a, b) => byTime(b, a))
  const recent = waiting.filter((s) => s.date >= shift(today(), -14))
  const entries = diary(cls).map((e) => timed(cls, e)).sort((a, b) => byTime(b, a))
  const found = entries.filter((e) => `${e.date} ${niceDate(e.date)} ${e.type} ${details(e).map((d) => d[1]).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()))
  const target = cls.sessions.find((s) => s.id === writing)
  const publish = (e, on) => updateClass(cls.id, (c) => { c.diary.find((x) => x.id === e.id).published = on }, on ? 'Published to students' : 'Hidden from students')

  return (
    <div className="space-y-3">
      <Card>
        <Heading>To record</Heading>
        {waiting.length ? (
          <ul className="divide-y divide-night/8 text-sm">
            {(older ? waiting : recent).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span><span className="block font-medium">{when(s)} <span className="font-normal text-night/55">{s.type}</span></span><span className="text-night/55">{lessonFor(cls, s.id)?.topics.map((t) => t.title).join(', ') || 'No lesson plan'}</span></span>
                <Button variant="light" disabled={archived} aria-label={`Write diary, ${when(s)}`} onClick={() => setWriting(s.id)}>Write diary</Button>
              </li>
            ))}
          </ul>
        ) : <p className={note}>Every session so far has a diary entry.</p>}
        {waiting.length > recent.length && <button type="button" className={`mt-2 ${link}`} onClick={() => setOlder(!older)}>{older ? 'Show the last two weeks only' : `Show ${waiting.length - recent.length} older sessions`}</button>}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">History</h2>
        <Search value={query} onChange={setQuery} label="Search entries" />
      </div>
      {!found.length ? <Empty>{entries.length ? 'No entry matches your search.' : 'No diary entries yet.'}</Empty> : (
        <ul className="space-y-2">
          {found.map((e, i) => (
            <li key={e.id} className="rounded-3xl border border-night/6 bg-white px-5 py-3">
              <details open={i === 0}>
                <summary className={`flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm ${ring}`}>
                  <span><strong>{when(e)}</strong> <span className="text-night/55">{e.type}</span><span className="block text-night/65">{[...e.topics.filter((t) => t.status !== 'missed').map((t) => t.title), ...e.extra].join(', ') || 'Nothing covered'}</span></span>
                  <span className="flex gap-1">{e.topics.some((t) => t.status !== 'done') && <Chip tone="warn">Incomplete</Chip>}<Chip tone={e.published ? 'good' : 'plain'}>{e.published ? 'Published' : 'Private'}</Chip></span>
                </summary>
                <EntryDetails entry={e} />
                {!archived && (
                  <p className="mt-3 flex gap-4">
                    {!e.gone && <button type="button" className={link} onClick={() => setWriting(e.sessionId)}>Edit</button>}
                    <button type="button" className={link} onClick={() => publish(e, !e.published)}>{e.published ? 'Hide from students' : 'Publish to students'}</button>
                  </p>
                )}
              </details>
            </li>
          ))}
        </ul>
      )}
      {target && <DiaryForm key={target.id} cls={cls} session={target} onClose={() => { setWriting(''); done() }} />}
    </div>
  )
}
