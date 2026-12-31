/* Sessions waiting to be written up, then everything recorded so far. */
import { ChevronDown, PenLine } from 'lucide-react'
import { useState } from 'react'
import { ring } from '../../../../components/portal/ui'
import { byTime, diary, entryFor, lessonFor, timed } from '../../../../teaching/model'
import { niceDate, today } from '../../lib/grades'
import { updateClass } from '../../services/teacherApi'
import { Chip, Empty, Search, note } from '../kit'
import { shift } from '../sessionForm'
import DiaryForm from './DiaryForm'
import EntryDetails, { details } from './EntryDetails'
import { when } from './PlanForm'
import { DateTile, action, panel, solid } from './parts'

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
      <section className={`${panel} overflow-hidden`}>
        <div className="flex items-center justify-between gap-3 border-b border-night/8 px-4 py-3">
          <h2 className="font-display font-bold">To record</h2>
          {waiting.length > 0 && <span className="rounded-md bg-warning/30 px-2 py-1 text-xs font-semibold">{waiting.length} pending</span>}
        </div>
        {waiting.length ? (
          <ul className="divide-y divide-night/8 text-sm">
            {(older ? waiting : recent).map((s) => {
              const topics = lessonFor(cls, s.id)?.topics.map((t) => t.title).join(', ')
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-4 px-4 py-3 hover:bg-night/[0.025]">
                  <DateTile date={s.date} dark={s.date === today()} />
                  <p className="min-w-40 flex-1">
                    <span className={`block font-semibold ${topics ? '' : 'text-night/45'}`}>{topics || 'No lesson plan'}</span>
                    <span className="block text-xs text-night/55">{niceDate(s.date)} · {s.start} · {s.type}</span>
                  </p>
                  <button type="button" className={solid} disabled={archived} aria-label={`Write diary, ${when(s)}`} onClick={() => setWriting(s.id)}><PenLine size={14} aria-hidden /> Write diary</button>
                </li>
              )
            })}
          </ul>
        ) : <p className={`px-4 py-6 ${note}`}>Every session so far has a diary entry.</p>}
        {waiting.length > recent.length && <button type="button" className={`w-full border-t border-night/8 py-3 text-xs font-semibold hover:bg-night/4 ${ring}`} onClick={() => setOlder(!older)}>{older ? 'Show the last two weeks only' : `Show ${waiting.length - recent.length} older sessions`}</button>}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">History</h2>
        <Search value={query} onChange={setQuery} label="Search entries" />
      </div>
      {!found.length ? <Empty>{entries.length ? 'No entry matches your search.' : 'No diary entries yet.'}</Empty> : (
        <ul className="space-y-2">
          {found.map((e, i) => (
            <li key={e.id} className={`${panel} px-4 py-3`}>
              <details open={i === 0} className="group">
                <summary className={`flex cursor-pointer list-none flex-wrap items-center gap-4 text-sm [&::-webkit-details-marker]:hidden ${ring}`}>
                  <DateTile date={e.date} />
                  <span className="min-w-40 flex-1"><span className="block font-semibold">{[...e.topics.filter((t) => t.status !== 'missed').map((t) => t.title), ...e.extra].join(', ') || 'Nothing covered'}</span><span className="block text-xs text-night/55">{niceDate(e.date)} · {e.start} · {e.type}</span></span>
                  <span className="flex items-center gap-1.5">{e.topics.some((t) => t.status !== 'done') && <Chip tone="warn">Incomplete</Chip>}<Chip tone={e.published ? 'good' : 'plain'}>{e.published ? 'Published' : 'Private'}</Chip><ChevronDown size={16} aria-hidden className="text-night/45 transition-transform group-open:rotate-180" /></span>
                </summary>
                <div className="mt-3 border-t border-night/8 pt-2 [&_dl]:gap-y-3">
                  <EntryDetails entry={e} />
                  {!archived && (
                    <p className="mt-4 flex gap-2">
                      {!e.gone && <button type="button" className={action} onClick={() => setWriting(e.sessionId)}>Edit</button>}
                      <button type="button" className={e.published ? action : solid} onClick={() => publish(e, !e.published)}>{e.published ? 'Hide from students' : 'Publish to students'}</button>
                    </p>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      {target && <DiaryForm key={target.id} cls={cls} session={target} onClose={() => { setWriting(''); done() }} />}
    </div>
  )
}
