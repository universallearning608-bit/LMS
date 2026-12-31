/* The learning screen: curriculum on the left, the lesson in the middle. The instructor preview uses it too.
   record: this learner's enrolment. change(fn): update it. */
import { ArrowLeft, ArrowRight, Award, Bookmark, CircleCheck, ClipboardCheck, List, PlayCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Progress, Tabs, ring } from '../components/portal/ui'
import { ICONS } from '../content/icons'
import { printNotes } from '../content/rich'
import AssessmentView from './AssessmentView'
import LessonView from './LessonView'
import { isComplete, outline, progressOf, uid } from './model'

export default function Player({ content, record, change, announcements = [], threads = [], peers, onAsk, back, start }) {
  const list = outline(content)
  const [at, setAt] = useState(() => start || record.last || list[0]?.key || '')
  const [tab, setTab] = useState('qa')
  const [showList, setShowList] = useState(false)
  const i = list.findIndex((x) => x.key === at)
  const entry = at === 'certificate' ? null : list[i] ?? list[0]
  const progress = progressOf(content, record)
  const complete = isComplete(content, record)
  const lesson = entry?.l

  const go = (key) => { setAt(key); setShowList(false); window.scrollTo(0, 0) }
  const save = (id, patch) => change((r) => { r.progress[id] = { ...r.progress[id], opened: true, at: new Date().toISOString(), ...patch } })
  useEffect(() => {
    if (!lesson) return
    change((r) => { r.last = lesson.id; r.progress[lesson.id] = { ...r.progress[lesson.id], opened: true, at: new Date().toISOString() } })
  }, [lesson?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (complete && !record.completedAt) change((r) => { r.completedAt = new Date().toISOString() }) }, [complete]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!list.length) return <Card><p className="text-sm text-night/60">This course has no lessons yet.</p><button type="button" onClick={back} className="mt-2 text-sm underline">Back</button></Card>

  const item = (x) => {
    const done = x.l ? record.progress[x.key]?.done : record.attempts[x.key]?.length
    const Icon = x.l ? ICONS[x.l.type] ?? PlayCircle : ClipboardCheck
    return (
      <li key={x.key}>
        <button type="button" aria-current={at === x.key ? 'step' : undefined} onClick={() => go(x.key)} className={`flex w-full items-center gap-2.5 relative rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-200 ease-out before:absolute before:inset-y-2 before:left-0 before:w-0.75 before:rounded-full before:bg-night before:opacity-0 hover:bg-night/4 aria-[current=step]:bg-mint/20 aria-[current=step]:font-semibold aria-[current=step]:before:opacity-100 ${ring}`}>
          {done ? <CircleCheck size={16} className="shrink-0 text-mint-deep" aria-label="Done" /> : <Icon size={16} className="shrink-0 opacity-55" aria-hidden />}
          <span className="min-w-0 flex-1"><span className="block truncate">{x.l?.title || x.a.title}</span><span className="block text-xs font-normal opacity-55">{x.l ? `${x.l.duration} min` : 'Assessment'}</span></span>
          {record.bookmarks.includes(x.key) && <Bookmark size={13} fill="currentColor" aria-label="Saved" />}
        </button>
      </li>
    )
  }
  const groups = [...content.modules.map((m, n) => [m.id, `Module ${n + 1}: ${m.title}`, list.filter((x) => x.m === m)]), ['final', 'Final assessment', list.filter((x) => !x.m)]].filter((g) => g[2].length)
  const marked = lesson && record.bookmarks.includes(lesson.id)

  return (
    <div className="space-y-3">
      <section aria-label="Course progress" className="relative overflow-hidden rounded-2xl border border-night/8 bg-white px-5 py-4 shadow-sm shadow-night/5 sm:px-6">
        <button type="button" onClick={back} className={`mb-2 inline-flex items-center gap-1 text-xs font-medium text-night/55 transition-colors hover:text-night ${ring}`}><ArrowLeft size={13} aria-hidden /> Back to course</button>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold tracking-tight">{content.title}</h2>
            <p className="mt-0.5 text-sm text-night/55">{progress.done} of {progress.lessons} lessons · {progress.cleared} of {content.assessments.length} assessments passed</p>
          </div>
          <div className="w-full sm:w-64">
            <p className="mb-1.5 flex justify-between text-xs"><span className="text-night/55">Course progress</span><span className="font-semibold tabular-nums">{progress.percent}%</span></p>
            <Progress value={progress.percent} label="Course progress" bar="bg-mint-deep" />
          </div>
        </div>
      </section>

      <Button variant="light" className="w-full lg:!hidden" onClick={() => setShowList(!showList)}><List size={15} aria-hidden /> {showList ? 'Hide curriculum' : 'Curriculum'}</Button>

      <div className="grid items-start gap-3 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <Card className={`!rounded-2xl !p-2 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto ${showList ? '' : 'hidden'}`}>
          <nav aria-label="Curriculum" className="divide-y divide-night/8">
            {groups.map(([id, title, rows]) => <div key={id} className="py-2 first:pt-1"><p className="px-3 py-1.5 text-xs font-bold text-night">{title}</p><ul className="space-y-0.5">{rows.map(item)}</ul></div>)}
            {content.settings.certificate && <button type="button" aria-current={at === 'certificate' ? 'step' : undefined} onClick={() => go('certificate')} className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-3 text-left text-sm font-semibold transition-colors duration-200 hover:bg-night/4 aria-[current=step]:bg-mint/20 ${ring}`}><Award size={17} aria-hidden /> Certificate</button>}
          </nav>
        </Card>

        <div className="min-w-0 space-y-3">
          {at === 'certificate' ? <Certificate content={content} record={record} complete={complete} progress={progress} /> : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-night/55">{entry.m?.title ?? 'End of course'}</p>
                  <h3 className="font-display text-2xl font-semibold tracking-tight">{lesson?.title ?? entry.a.title}</h3>
                </div>
                {lesson && <Button variant="light" aria-pressed={marked} onClick={() => change((r) => { r.bookmarks = marked ? r.bookmarks.filter((b) => b !== lesson.id) : [...r.bookmarks, lesson.id] })}><Bookmark size={15} fill={marked ? 'currentColor' : 'none'} aria-hidden /> {marked ? 'Saved' : 'Save lesson'}</Button>}
              </div>
              {lesson
                ? <LessonView key={lesson.id} lesson={lesson} value={record.progress[lesson.id]} onSave={(patch) => save(lesson.id, patch)} peers={lesson.type === 'discussion' ? peers?.(lesson) : []} />
                : <AssessmentView key={entry.key} assessment={entry.a} tries={record.attempts[entry.key]} onSubmit={(t) => change((r) => { r.attempts[entry.key] = [...(r.attempts[entry.key] ?? []), t] })} />}
              <div className="flex items-center justify-between gap-2 border-t border-night/10 pt-3">
                <Button variant="light" disabled={i <= 0} onClick={() => go(list[i - 1].key)}><ArrowLeft size={15} aria-hidden /> Previous</Button>
                {i < list.length - 1
                  ? <Button onClick={() => go(list[i + 1].key)}>Next <ArrowRight size={15} aria-hidden /></Button>
                  : content.settings.certificate && <Button onClick={() => go('certificate')}>Certificate <Award size={15} aria-hidden /></Button>}
              </div>
              {(content.settings.discussions || content.settings.announcements) && (
                <Card className="space-y-3">
                  <Tabs label="Course talk" value={content.settings.discussions ? tab : 'news'} onChange={setTab} options={[...(content.settings.discussions ? [['qa', 'Questions and doubts']] : []), ...(content.settings.announcements ? [['news', `Announcements (${announcements.length})`]] : [])]} />
                  {content.settings.discussions && tab === 'qa'
                    ? <Questions key={entry.key} list={threads.filter((t) => t.lessonId === entry.key)} onAsk={(text) => onAsk({ id: uid(), lessonId: entry.key, text })} />
                    : <ul className="divide-y divide-night/8">{announcements.map((n) => <li key={n.id} className="py-3 text-sm"><p className="font-semibold">{n.title}</p><p className="whitespace-pre-wrap text-night/70">{n.text}</p><p className="text-xs text-night/45">{new Date(n.at).toLocaleDateString()}</p></li>)}{!announcements.length && <li className="py-3 text-sm text-night/55">No announcements yet.</li>}</ul>}
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Questions({ list, onAsk }) {
  const [text, setText] = useState('')
  return (
    <div className="space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onAsk(text.trim()); setText('') } }} className="flex gap-2 max-sm:flex-col">
        <input aria-label="Your question about this lesson" placeholder="Ask about this lesson" value={text} onChange={(e) => setText(e.target.value)} className="h-10 min-w-0 flex-1 rounded-full border border-night/12 bg-white px-4 text-sm focus-visible:outline-2 focus-visible:outline-night" />
        <Button type="submit" disabled={!text.trim()}>Ask</Button>
      </form>
      <ul className="divide-y divide-night/8">
        {list.map((t) => (
          <li key={t.id} className="py-3 text-sm">
            <p className="font-semibold">{t.name}</p><p className="whitespace-pre-wrap">{t.text}</p>
            {t.replies.map((r) => <p key={r.id} className="mt-2 rounded-2xl bg-night/5 px-3 py-2"><span className="font-semibold">{r.name}{r.staff ? ' (instructor)' : ''}</span><span className="block whitespace-pre-wrap">{r.text}</span></p>)}
          </li>
        ))}
        {!list.length && <li className="py-3 text-sm text-night/55">No questions on this lesson yet.</li>}
      </ul>
    </div>
  )
}

function Certificate({ content, record, complete, progress }) {
  if (!complete) return (
    <Card className="space-y-2 text-center">
      <Award size={36} className="mx-auto text-night/30" aria-hidden />
      <h3 className="font-display text-xl font-semibold">Certificate locked</h3>
      <p className="text-sm text-night/60">Complete {content.settings.completion}% of the lessons{content.settings.needPass && content.assessments.length ? ' and pass every assessment' : ''}. You have finished {progress.done} of {progress.lessons} lessons and passed {progress.cleared} of {content.assessments.length} assessments.</p>
    </Card>
  )
  const date = new Date(record.completedAt ?? Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const safe = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return (
    <div className="space-y-3">
      <div className="rounded-3xl border-8 border-night bg-white p-8 text-center">
        <Award size={40} className="mx-auto text-mint-deep" aria-hidden />
        <p className="mt-2 text-xs font-semibold tracking-[0.25em] text-night/50 uppercase">Certificate of completion</p>
        <p className="mt-4 font-display text-3xl font-bold">{record.name}</p>
        <p className="mt-2 text-sm text-night/60">has completed</p>
        <p className="font-display text-xl font-semibold">{content.title}</p>
        <p className="mt-4 text-sm">{content.instructor.name}, {content.instructor.institution}</p>
        <p className="text-xs text-night/50">{date}</p>
      </div>
      <Button onClick={() => printNotes('Certificate of completion', `<p>This certifies that <b>${safe(record.name)}</b> completed <b>${safe(content.title)}</b>.</p><p>${safe(content.instructor.name)}, ${safe(content.instructor.institution)}<br>${date}</p>`)}>Download as PDF</Button>
    </div>
  )
}
