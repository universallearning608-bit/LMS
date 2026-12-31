/* What actually happened in one session. The planned topics come from its lesson plan. */
import { useState } from 'react'
import { Button, Drawer } from '../../../../components/portal/ui'
import { ENGAGEMENT, STATUS, curriculumTopics, diary, emptyText, entryFor, lessonFor, topicStatus, unitsOf } from '../../../../teaching/model'
import { classTitle } from '../../lib/classes'
import { niceDate, nowLocal } from '../../lib/grades'
import { uid, updateClass } from '../../services/teacherApi'
import { field } from '../kit'
import { when } from './PlanForm'
import { Box, TopicPicker, error, footer, sheet } from './parts'

export default function DiaryForm({ cls, session, onClose }) {
  const entry = entryFor(cls, session.id)
  const plan = lessonFor(cls, session.id)
  const [v, setV] = useState(() => ({
    topics: entry?.topics ?? (plan?.topics ?? []).map((t) => ({ ...t, status: '', planned: true })),
    reason: entry?.reason ?? '', extra: (entry?.extra ?? []).join('\n'), homework: entry?.homework ?? '', activities: entry?.activities ?? '',
    summary: entry?.summary ?? '', next: entry?.next ?? '', observations: entry?.observations ?? '', engagement: entry?.engagement ?? '', remarks: entry?.remarks ?? '',
  }))
  const [left, setLeft] = useState({})
  const set = (name) => (value) => setV((x) => ({ ...x, [name]: value }))
  const mark = (id, status) => set('topics')(v.topics.map((t) => (t.id === id ? { ...t, status } : t)))
  /* topics ticked outside the plan count as covered until changed */
  const pickMore = (list) => set('topics')([...v.topics.filter((t) => t.planned), ...list.map((t) => v.topics.find((x) => x.id === t.id) ?? { ...t, status: 'done', planned: false })])
  const planned = v.topics.filter((t) => t.planned)
  const more = v.topics.filter((t) => !t.planned)
  const short = v.topics.some((t) => t.status === 'partial' || t.status === 'missed')
  const unmarked = v.topics.some((t) => !t.status)
  const valid = !unmarked && (!short || !emptyText(v.reason)) && (v.topics.length > 0 || !emptyText(v.extra))
  const known = curriculumTopics(cls)

  const save = (published) => {
    if (!valid) return
    const clean = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' ? x.trim() : x]))
    updateClass(cls.id, (c) => {
      const next = { ...clean, reason: short ? clean.reason : '', extra: clean.extra.split('\n').map((x) => x.trim()).filter(Boolean), id: entry?.id ?? uid(), sessionId: session.id, date: session.date, start: session.start, end: session.end, type: session.type, published, savedAt: nowLocal() }
      c.diary = [...(c.diary ?? []).filter((e) => e.id !== next.id), next]
      /* the curriculum page shows attendance under each unit, so note which unit this session taught */
      const unit = next.topics.find((t) => t.status !== 'missed')?.unitId
      if (unit && !c.unitLinks?.[session.id]) c.unitLinks = { ...c.unitLinks, [session.id]: unit }
    }, published ? `Published the diary for ${niceDate(session.date)}` : `Saved the diary for ${niceDate(session.date)}`)
    onClose()
  }

  const group = (title, hint) => (
    <div className="-mx-5 mt-2 border-y border-night/8 bg-night/[0.035] px-5 py-2.5 sm:-mx-6 sm:px-6">
      <h3 className="font-display text-sm font-bold">{title}</h3>
      <p className="text-xs text-night/50">{hint}</p>
    </div>
  )

  return (
    <Drawer title={entry ? 'Edit diary entry' : 'Teaching diary'} onClose={onClose}>
      <div className="rounded-xl bg-night px-4 py-3 text-ink">
        <p className="text-sm font-semibold">{classTitle(cls)}</p>
        <p className="mt-0.5 text-xs text-ink/65">{when(session)} to {session.end} · {session.type}{session.room ? ` · ${session.room}` : ''}</p>
      </div>
      <form noValidate onSubmit={(e) => { e.preventDefault(); save(true) }} className={`mt-5 space-y-4 ${sheet}`}>
        {group('Topics', plan ? 'Planned topics come from the lesson plan. Mark each one.' : 'This session had no lesson plan. Tick what you taught.')}
        {planned.length > 0 && (
          <ul className="space-y-3">
            {planned.map((t) => (
              <li key={t.id}>
                <p className="text-sm font-medium">{t.title}</p>
                <div role="radiogroup" aria-label={`${t.title}: how far`} className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-night/5 p-1">
                  {Object.entries(STATUS).map(([key, label]) => (
                    <label key={key} className="cursor-pointer rounded-lg px-2 py-2 text-center text-xs font-semibold has-checked:bg-night has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-night">
                      <input type="radio" name={t.id} className="sr-only" checked={t.status === key} onChange={() => mark(t.id, key)} />{label}
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
        {unmarked && <p className="text-xs text-night/55">Mark every planned topic to save.</p>}
        {known.length > 0 && (
          <details open={!plan}>
            <summary className="cursor-pointer text-sm font-medium">{plan ? 'Also taught from the curriculum' : 'Curriculum topics taught'}{more.length > 0 && ` (${more.length})`}</summary>
            <div className="mt-2">
              <TopicPicker units={unitsOf(cls).map((u) => ({ ...u, topics: u.topics.filter((t) => !planned.some((p) => p.id === t.id)) })).filter((u) => u.topics.length)} picked={more} status={topicStatus(diary(cls))} onChange={pickMore} />
              {more.map((t) => (
                <label key={t.id} className="mt-2 flex items-center justify-between gap-3 text-sm">{t.title}
                  <select value={t.status} onChange={(e) => mark(t.id, e.target.value)} className={`${field} !mt-0 !h-9 !w-40`}>{Object.entries(STATUS).filter(([k]) => k !== 'missed').map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select>
                </label>
              ))}
            </div>
          </details>
        )}
        {short && <Box label="Why was coverage incomplete?" value={v.reason} onChange={set('reason')} onBlur={() => setLeft((l) => ({ ...l, reason: true }))} problem={left.reason && emptyText(v.reason) && 'Give a reason for topics not fully covered.'} hint="Only you see this." />}
        <Box label="Additional topics taught" value={v.extra} onChange={set('extra')} hint="Outside the curriculum, one per line." />
        {!v.topics.length && emptyText(v.extra) && <p className={error}>Add at least one topic you taught.</p>}

        {group('Shared with students', 'Visible once you publish the entry, with the topics above.')}
        <Box label="Lesson summary" value={v.summary} onChange={set('summary')} />
        <Box label="Homework" value={v.homework} onChange={set('homework')} />
        <Box label="Activities" value={v.activities} onChange={set('activities')} />

        {group('Only you', 'Students never see these.')}
        <Box label="Teaching observations" value={v.observations} onChange={set('observations')} />
        <label className="block text-sm font-medium">Student engagement
          <select value={v.engagement} onChange={(e) => set('engagement')(e.target.value)} className={`${field} font-normal`}><option value="">Not noted</option>{ENGAGEMENT.map((x) => <option key={x}>{x}</option>)}</select>
        </label>
        <Box label="Other private remarks" value={v.remarks} onChange={set('remarks')} />
        <Box label="Plan for the next session" value={v.next} onChange={set('next')} />

        <div className={`flex gap-2 ${footer}`}>
          <Button type="submit" className="flex-1 !rounded-lg" disabled={!valid}>Save and publish</Button>
          <Button variant="light" className="flex-1 !rounded-lg" disabled={!valid} onClick={() => save(false)}>{entry?.published ? 'Unpublish and save' : 'Save privately'}</Button>
        </div>
      </form>
    </Drawer>
  )
}
