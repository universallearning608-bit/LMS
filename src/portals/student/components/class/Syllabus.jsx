/* The published curriculum of one class. A curriculum that is only an uploaded document is shown as that
   document, with no empty sections around it. */
import { useEffect, useState } from 'react'
import CurriculumView from '../../../../curriculum/View'
import Documents from '../../../../curriculum/Documents'
import { sampleBlob } from '../../../../curriculum/sample'
import { cleanDoc } from '../../../../curriculum/model'
import { fileBlob } from '../../../../assignments/model'
import { scheduleText, roomOf } from '../../../teacher/lib/classes'
import { niceDate } from '../../../teacher/lib/grades'
import { classLink } from '../../services/learning'
import { Card, Heading, ring } from '../ui'

export default function Syllabus({ entry }) {
  const { cls, doc } = entry
  if (!doc) return <p className="rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55">Your educator has not published the curriculum yet. It appears here as soon as they do.</p>
  const d = cleanDoc(doc)
  const onlyFiles = d.files.length > 0 && !d.units.length && !d.objectives.length && !d.clos.length && !d.plan.length && !d.assessments.length
  const pdf = d.files.find((f) => /\.pdf$/i.test(f.name))

  const work = (unit) => (cls.modules.some((m) => m.unit === unit.title)
    ? <p className="mt-3 text-sm"><a className={`font-medium underline underline-offset-4 ${ring}`} href={classLink(cls, 'materials')}>Learning materials for this unit</a></p>
    : null)

  return (
    <div className="space-y-3">
      <p className="text-sm text-night/55">Version {doc.version}, published {niceDate(doc.publishedAt.slice(0, 10))}</p>
      {pdf && !d.units.length && <Pdf key={pdf.fileId} file={pdf} />}
      {onlyFiles
        ? <Card><Heading>Curriculum documents</Heading><Documents files={d.files} /></Card>
        : <CurriculumView cls={cls} doc={doc} work={work} />}
      {!onlyFiles && scheduleText(cls) && (
        <Card>
          <Heading>Weekly schedule</Heading>
          <p className="text-sm">{scheduleText(cls)}{roomOf(cls) && `, ${roomOf(cls)}`}</p>
        </Card>
      )}
    </div>
  )
}

/* the uploaded PDF, on the page */
function Pdf({ file }) {
  const [url, setUrl] = useState('')
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    let made = ''
    let live = true
    Promise.resolve(fileBlob(file)).then((blob) => (file.sample != null ? sampleBlob(file, blob) : blob)).catch(() => null).then((blob) => {
      if (!live) return
      if (!blob) return setMissing(true)
      made = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      setUrl(made)
    })
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [file])
  if (missing) return <p className="text-sm text-night/55">{file.name} is not stored in this browser.</p>
  return url ? <iframe title={file.name} src={url} className="h-[70svh] w-full rounded-3xl border border-night/10 bg-white" /> : null
}
