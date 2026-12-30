/* The guided course builder. Every change is saved as it is made. */
import { ArrowLeft, ArrowRight, Check, CloudCheck } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Progress, ring } from '../../../../components/portal/ui'
import { checklist } from '../../../../courses/model'
import { updateCourse } from '../../../../courses/store'
import { link } from '../kit'
import AssessmentStep from './AssessmentStep'
import BasicStep from './BasicStep'
import CurriculumStep from './CurriculumStep'
import PublishStep from './PublishStep'
import SettingsStep from './SettingsStep'

const steps = ['Basic information', 'Curriculum', 'Assessments', 'Course settings', 'Preview and publish']
const views = [BasicStep, CurriculumStep, AssessmentStep, SettingsStep, PublishStep]

export default function Studio({ course, step, go }) {
  const [saved, setSaved] = useState(true)
  const content = course.content
  const set = (change) => {
    let ok = true
    try { updateCourse(course.id, (c) => change(c.content)) } catch { ok = false }
    setSaved(ok)
  }
  const list = checklist(content)
  const done = Math.round((list.filter((x) => x.ok).length / list.length) * 100)
  const View = views[step]
  const to = (n) => go({ id: course.id, view: 'studio', step: n })

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => go()} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> All courses</button>
        <p role="status" className="inline-flex items-center gap-1.5 text-xs text-night/55"><CloudCheck size={15} aria-hidden /> {saved ? 'Saved automatically' : 'This browser could not save the last change'}</p>
      </div>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold tracking-tight">{content.title || 'Untitled course'}</h2>
          <p className="text-sm text-night/55">Required setup {done}% complete</p>
        </div>
        <Progress value={done} label="Required setup" />
        <ol className="flex gap-1.5 overflow-x-auto">
          {steps.map((name, n) => {
            const ready = list.filter((x) => x.step === n).every((x) => x.ok) && n < 4
            return (
              <li key={name} className="shrink-0 grow">
                <button type="button" aria-current={n === step ? 'step' : undefined} onClick={() => to(n)} className={`flex w-full items-center gap-2 rounded-full border border-night/10 px-3 py-2 text-sm whitespace-nowrap aria-[current=step]:border-night aria-[current=step]:bg-night aria-[current=step]:text-ink ${ring}`}>
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${ready ? 'bg-mint text-night' : 'bg-night/8'}`}>{ready ? <Check size={12} aria-label="Complete" /> : n + 1}</span>{name}
                </button>
              </li>
            )
          })}
        </ol>
      </Card>

      <View course={course} content={content} set={set} list={list} to={to} go={go} />

      <div className="flex justify-between gap-2">
        <Button variant="light" disabled={step === 0} onClick={() => to(step - 1)}><ArrowLeft size={15} aria-hidden /> Back</Button>
        {step < 4 && <Button onClick={() => to(step + 1)}>Next: {steps[step + 1]} <ArrowRight size={15} aria-hidden /></Button>}
      </div>
    </div>
  )
}
