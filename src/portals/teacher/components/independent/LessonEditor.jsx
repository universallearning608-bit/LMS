/* One lesson: its main content, an explanation, downloads and whether visitors may preview it. */
import { ArrowLeft, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Tabs } from '../../../../components/portal/ui'
import { PreviewLesson } from '../../../../courses/Detail'
import { LESSON_TYPES, lessonProblem } from '../../../../courses/model'
import { field, link, note } from '../kit'
import { ActivityFields, DiscussionFields, ResourceFields, VideoFields } from '../content/MediaFields'
import NoteFields from '../content/NoteFields'
import { Area, FileField, Label, Remove } from '../content/parts'

const fields = { video: VideoFields, resource: ResourceFields, activity: ActivityFields, discussion: DiscussionFields }

export default function LessonEditor({ content, lesson, module, change, close }) {
  const [view, setView] = useState('edit')
  const cls = { maxFileMB: 25, storageMB: 500, modules: content.modules }
  const Fields = fields[lesson.type]
  const problem = lessonProblem(lesson)
  useEffect(() => { window.scrollTo(0, 0) }, [])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={close} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Back to curriculum</button>
        <Tabs label="Lesson view" value={view} onChange={setView} options={[['edit', 'Edit'], ['preview', 'Student preview']]} />
      </div>
      <p className={note}>{module.title || 'Untitled module'}, {LESSON_TYPES[lesson.type].toLowerCase()}</p>
      {view === 'preview' ? <><h3 className="font-display text-2xl font-semibold">{lesson.title || 'Untitled lesson'}</h3><PreviewLesson lesson={lesson} /></> : (
        <>
          <Card className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
              <Label text="Lesson title"><input value={lesson.title} onChange={(e) => change({ title: e.target.value })} className={field} /></Label>
              <Label text="Duration (minutes)"><input type="number" min={1} max={600} value={lesson.duration} onChange={(e) => change({ duration: Math.max(0, Number(e.target.value)) })} className={field} /></Label>
            </div>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={lesson.preview} onChange={(e) => change({ preview: e.target.checked })} />Free preview: visitors can open this lesson before enrolling</label>
          </Card>

          {Fields && <Fields cls={cls} item={lesson} set={change} />}
          {lesson.type === 'note' && <NoteFields cls={cls} item={lesson} set={change} />}
          {lesson.type === 'slides' && <Card><Label text="Embed link" hint="Use the https:// embed address from Google Slides, PowerPoint for the web or similar."><input type="url" value={lesson.url} placeholder="https://" onChange={(e) => change({ url: e.target.value.trim() })} className={field} /></Label></Card>}
          {lesson.type === 'audio' && (
            <Card className="space-y-4">
              <FileField cls={cls} item={lesson} set={change} accept=".mp3,.wav,.m4a,.ogg" label="Audio file" />
              <Label text="Or an audio link"><input type="url" value={lesson.url} placeholder="https://" onChange={(e) => change({ url: e.target.value.trim() })} className={field} /></Label>
              <Label text="About this audio"><Area rows={3} value={lesson.about} onChange={(e) => change({ about: e.target.value })} /></Label>
            </Card>
          )}
          {lesson.type !== 'note' && (
            <div className="space-y-2">
              <p className="px-1 text-sm font-medium">Notes and explanation (optional)</p>
              <NoteFields cls={cls} item={{ ...lesson, source: undefined }} set={(p) => change({ html: p.html })} bare />
            </div>
          )}
          <Card className="space-y-3">
            <FileField cls={cls} item={{}} set={(f) => f.fileId && change({ downloads: [...lesson.downloads, f] })} accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.zip,.png,.jpg,.jpeg" label="Downloadable resources (PDF, Word, PowerPoint and more)" />
            {lesson.downloads.map((f) => <div key={f.fileId} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1 truncate">{f.name}</span><Remove label={`Remove ${f.name}`} onClick={() => change({ downloads: lesson.downloads.filter((x) => x.fileId !== f.fileId) })} /></div>)}
          </Card>
        </>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={close}><Check size={15} aria-hidden /> Done</Button>
        {problem && <p role="status" className={note}>Still needed: {problem}</p>}
      </div>
    </div>
  )
}
