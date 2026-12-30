/* One lesson as a student sees it. Also used for free previews and the instructor's preview. */
import { Check, CircleCheck, ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '../components/portal/ui'
import Viewer from '../content/Viewer'
import { draw, prose } from '../content/rich'
import { readFile } from '../portals/teacher/services/teacherApi'
import { Downloads } from './ui'

const files = { read: readFile }

function Audio({ lesson }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!lesson.fileId) return
    let made = ''
    readFile(lesson.fileId).then((blob) => { if (blob) { made = URL.createObjectURL(blob); setUrl(made) } }).catch(() => {})
    return () => made && URL.revokeObjectURL(made)
  }, [lesson.fileId])
  const src = lesson.fileId ? url : lesson.url
  return (
    <div className="rounded-3xl bg-night p-5 text-ink">
      {src ? <audio controls src={src} className="w-full" /> : <p className="text-sm text-ink/60">This audio is not stored in this browser.</p>}
      {lesson.about && <p className="mt-3 text-sm whitespace-pre-wrap text-ink/70">{lesson.about}</p>}
    </div>
  )
}

export default function LessonView({ lesson, value, onSave, peers }) {
  const own = lesson.type === 'slides' || lesson.type === 'audio'
  return (
    <div className="space-y-4">
      {lesson.type === 'slides' && (
        <>
          <iframe title={lesson.title} src={/^https:\/\//i.test(lesson.url) ? lesson.url : 'about:blank'} sandbox="allow-scripts allow-same-origin allow-popups" allow="fullscreen" className="aspect-video w-full rounded-3xl border border-night/10 bg-white" />
          <a href={lesson.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">Open in a new tab <ExternalLink size={14} aria-hidden /></a>
        </>
      )}
      {lesson.type === 'audio' && <Audio lesson={lesson} />}
      {!own && <Viewer item={lesson} value={value} onSave={onSave} files={files} peers={peers} />}
      {lesson.html && lesson.type !== 'note' && <article className={`rounded-3xl border border-night/8 bg-white px-5 py-3 sm:px-7 ${prose}`} dangerouslySetInnerHTML={{ __html: draw(lesson.html) }} />}
      {own && (value?.done
        ? <p className="flex items-center gap-2 text-sm font-medium text-night/60"><CircleCheck size={17} className="text-mint-deep" aria-hidden /> Completed</p>
        : <Button onClick={() => onSave({ done: true })}><Check size={15} aria-hidden /> Mark as done</Button>)}
      {lesson.downloads?.length > 0 && <div><h3 className="mb-2 text-sm font-semibold">Downloads</h3><Downloads files={lesson.downloads} read={readFile} /></div>}
    </div>
  )
}
