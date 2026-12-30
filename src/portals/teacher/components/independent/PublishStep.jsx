import { Check, CircleAlert } from 'lucide-react'
import { Button, Card, ring } from '../../../../components/portal/ui'
import { confirm, toast } from '../../services/notify'
import Preview from './Preview'
import { approve, publish, sendBack, unpublish } from './publishing'

export default function PublishStep({ course, content, list, to }) {
  const ready = list.every((x) => x.ok)
  const changed = JSON.stringify(content) !== JSON.stringify(course.live)
  const reviewed = content.settings.visibility === 'public'
  const label = reviewed ? (course.listed ? 'Submit update for review' : 'Submit for review') : course.listed ? 'Publish update' : 'Publish'
  const send = () => { publish(course.id); toast(reviewed ? 'Submitted for review' : 'Published') }
  return (
    <>
      <Card className="space-y-2">
        <h3 className="font-display text-base font-semibold">Required setup</h3>
        <ul className="divide-y divide-night/8 text-sm">
          {list.map((x) => (
            <li key={x.label} className="flex items-center gap-2.5 py-2">
              {x.ok ? <Check size={16} className="text-mint-deep" aria-label="Done" /> : <CircleAlert size={16} className="text-[#a4452b]" aria-label="Missing" />}
              <span className="flex-1">{x.label}</span>
              {!x.ok && <button type="button" onClick={() => to(x.step)} className={`text-xs font-semibold underline ${ring}`}>Fix</button>}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="space-y-3">
        <h3 className="font-display text-base font-semibold">Publish</h3>
        {course.status === 'review' ? (
          <>
            <p className="text-sm text-night/65">Waiting for institutional review. {course.listed && 'The earlier version stays in the gallery meanwhile.'}</p>
            <div className="rounded-2xl border border-dashed border-night/20 p-3">
              <p className="mb-2 text-xs font-semibold text-night/50">Demo only: act as the reviewer</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => { approve(course.id); toast('Approved and published') }}>Approve</Button>
                <Button variant="light" onClick={() => { sendBack(course.id, 'Add more detail to the description and lesson notes.'); toast('Returned with a comment') }}>Request changes</Button>
              </div>
            </div>
          </>
        ) : (
          <>
            {course.reviewNote && <p className="rounded-2xl bg-warning/25 px-3 py-2 text-sm">Reviewer: {course.reviewNote}</p>}
            <p className="text-sm text-night/65">{course.listed ? `Version ${course.version} is in the gallery. ${changed ? 'You have changes that learners cannot see yet.' : 'It is up to date.'}` : reviewed ? 'Public courses are reviewed before they appear in the gallery.' : 'This goes live as soon as you publish.'}</p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!ready || course.status === 'archived' || (course.listed && !changed)} onClick={send}>{label}</Button>
              {course.listed && <Button variant="light" onClick={async () => { if (await confirm('Unpublish this course?', 'It leaves the gallery. Enrolled learners keep their progress but cannot open it until you publish again.', 'Unpublish')) { unpublish(course.id); toast('Unpublished') } }}>Unpublish</Button>}
            </div>
          </>
        )}
      </Card>
      <Preview content={content} embedded />
    </>
  )
}
