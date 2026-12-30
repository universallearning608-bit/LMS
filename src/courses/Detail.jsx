/* The course page: what it teaches, what is inside, who teaches it. `action` is the enrol area. */
import { Check, ChevronDown, ClipboardCheck, Lock, PlayCircle } from 'lucide-react'
import { useState } from 'react'
import { Card, ring } from '../components/portal/ui'
import Modal from '../assignments/Modal'
import { ICONS } from '../content/icons'
import { readFile } from '../portals/teacher/services/teacherApi'
import LessonView from './LessonView'
import { ASSESSMENT_TYPES, LESSON_TYPES, VISIBILITY, assessmentsFor, length, lessonsOf, minutesOf } from './model'
import { Cover, Meta } from './ui'

function Promo({ promo }) {
  const [url, setUrl] = useState('')
  const yt = promo.url?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/)?.[1]
  if (yt) return <iframe title="Promotional video" src={`https://www.youtube-nocookie.com/embed/${yt}`} allow="fullscreen; encrypted-media" className="aspect-video w-full rounded-2xl" />
  if (/^https?:\/\/\S+\.(mp4|webm)/i.test(promo.url)) return <video controls src={promo.url} className="aspect-video w-full rounded-2xl" />
  if (promo.fileId) return url ? <video controls autoPlay src={url} className="aspect-video w-full rounded-2xl" /> : <button type="button" className="text-sm font-medium underline" onClick={async () => { const b = await readFile(promo.fileId); if (b) setUrl(URL.createObjectURL(b)) }}>Play the promotional video</button>
  if (promo.url) return <a href={promo.url} target="_blank" rel="noreferrer" className="text-sm font-medium underline">Watch the promotional video</a>
  return null
}

export default function Detail({ content, students, action }) {
  const [preview, setPreview] = useState(null)
  const [open, setOpen] = useState(() => new Set([content.modules[0]?.id]))
  const flip = (id) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const s = content.settings
  const who = content.instructor
  const row = 'flex items-center gap-3 py-2.5 text-sm'
  const final = assessmentsFor(content, '')
  return (
    <div className="space-y-3">
      <section className="grid items-center gap-5 overflow-hidden rounded-3xl bg-night p-5 text-ink md:grid-cols-[minmax(0,1fr)_20rem] lg:p-7">
        <div className="space-y-3">
          <p className="text-xs font-semibold text-mint">{content.category}{content.subcategory && `, ${content.subcategory}`}</p>
          <h2 className="font-display text-3xl leading-tight font-bold tracking-tight">{content.title || 'Untitled course'}</h2>
          <p className="text-ink/75">{content.subtitle}</p>
          <Meta content={content} className="text-ink/65" />
          <p className="text-sm">{who.name}, <span className="text-ink/65">{who.institution}</span></p>
          {students != null && <p className="text-xs text-ink/55">{students} enrolled</p>}
        </div>
        <div className="space-y-3 rounded-2xl bg-white p-3 text-night">
          <Cover content={content} className="rounded-xl" />
          {action}
        </div>
      </section>

      {(content.promo.url || content.promo.fileId) && <Card><h3 className="mb-2 font-display text-lg font-semibold">Course introduction</h3><Promo promo={content.promo} /></Card>}

      {content.objectives.some((o) => o.trim()) && (
        <Card>
          <h3 className="mb-3 font-display text-lg font-semibold">What you will learn</h3>
          <ul className="grid gap-2 sm:grid-cols-2">{content.objectives.filter((o) => o.trim()).map((o, i) => <li key={i} className="flex gap-2 text-sm"><Check size={16} className="mt-0.5 shrink-0 text-mint-deep" aria-hidden /> {o}</li>)}</ul>
          {content.skills.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{content.skills.map((k) => <span key={k} className="rounded-full bg-night/6 px-3 py-1 text-xs font-medium">{k}</span>)}</div>}
        </Card>
      )}

      <Card>
        <h3 className="font-display text-lg font-semibold">Curriculum</h3>
        <p className="mb-2 text-sm text-night/55">{content.modules.length} modules, {lessonsOf(content).length} lessons, {length(minutesOf(content))}</p>
        <div className="divide-y divide-night/10 rounded-2xl border border-night/10">
          {content.modules.map((m, i) => (
            <div key={m.id}>
              <button type="button" aria-expanded={open.has(m.id)} onClick={() => flip(m.id)} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${ring}`}>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Module {i + 1}: {m.title}</span>{m.summary && <span className="block text-xs text-night/55">{m.summary}</span>}</span>
                <span className="text-xs text-night/50">{m.items.length} lessons</span>
                <ChevronDown size={16} aria-hidden className={open.has(m.id) ? 'rotate-180' : ''} />
              </button>
              {open.has(m.id) && (
                <ul className="divide-y divide-night/6 px-4 pb-2">
                  {m.items.map((l) => {
                    const Icon = ICONS[l.type] ?? PlayCircle
                    return (
                      <li key={l.id} className={row}>
                        <Icon size={15} aria-hidden className="shrink-0 text-night/50" />
                        <span className="min-w-0 flex-1"><span className="block truncate">{l.title || 'Untitled lesson'}</span><span className="text-xs text-night/45">{LESSON_TYPES[l.type]}</span></span>
                        {l.preview ? <button type="button" onClick={() => setPreview(l)} className={`text-xs font-semibold underline underline-offset-4 ${ring}`}>Preview</button> : <Lock size={13} aria-label="For enrolled students" className="text-night/30" />}
                        <span className="w-14 text-right text-xs text-night/45 tabular-nums">{l.duration} min</span>
                      </li>
                    )
                  })}
                  {assessmentsFor(content, m.id).map((a) => <li key={a.id} className={row}><ClipboardCheck size={15} aria-hidden className="text-night/50" /><span className="flex-1">{a.title}</span><span className="text-xs text-night/45">{ASSESSMENT_TYPES[a.type]}</span></li>)}
                </ul>
              )}
            </div>
          ))}
          {final.map((a) => <div key={a.id} className="flex items-center gap-3 px-4 py-3 text-sm"><ClipboardCheck size={16} aria-hidden /><span className="flex-1 font-semibold">{a.title}</span><span className="text-xs text-night/50">Final {ASSESSMENT_TYPES[a.type].toLowerCase()}</span></div>)}
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card className="space-y-3 text-sm">
          <h3 className="font-display text-lg font-semibold">About this course</h3>
          <p className="whitespace-pre-wrap text-night/75">{content.description}</p>
          {content.prerequisites && <div><h4 className="font-semibold">Prerequisites</h4><p className="text-night/70">{content.prerequisites}</p></div>}
          {content.audience && <div><h4 className="font-semibold">Who it is for</h4><p className="text-night/70">{content.audience}</p></div>}
          <dl className="grid grid-cols-2 gap-2 border-t border-night/8 pt-3 text-xs">
            {[['Access', s.accessDays > 0 ? `${s.accessDays} days` : 'No time limit'], ['Pace', s.pace === 'scheduled' ? `${s.start} to ${s.end}` : 'Self-paced'], ['Enrolment', s.enrolment === 'approval' ? 'Instructor approves' : 'Open'], ['Certificate', s.certificate ? 'On completion' : 'Not offered'], ['Availability', VISIBILITY[s.visibility]], ['Language', content.language]].map(([k, v]) => <div key={k}><dt className="text-night/50">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
        </Card>
        <Card className="space-y-2 text-sm">
          <h3 className="font-display text-lg font-semibold">Your instructor</h3>
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-night font-display text-mint">{who.name.replace(/^(Dr|Prof)\.?\s+/, '').split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
            <div><p className="font-semibold">{who.name}</p><p className="text-night/55">{who.headline}</p><p className="text-night/55">{who.institution}</p></div>
          </div>
          <p>{who.credentials}</p>
          <p className="text-night/70">{who.bio}</p>
        </Card>
      </div>

      {preview && <Modal wide title={`Preview: ${preview.title}`} onClose={() => setPreview(null)}><PreviewLesson key={preview.id} lesson={preview} /></Modal>}
    </div>
  )
}

export function PreviewLesson({ lesson }) {
  const [value, setValue] = useState({})
  return <LessonView lesson={lesson} value={value} onSave={(patch) => setValue((v) => ({ ...v, ...patch }))} />
}
