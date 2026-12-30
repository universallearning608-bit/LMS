import { Card } from '../../../../components/portal/ui'
import { VISIBILITY } from '../../../../courses/model'
import { useCourses } from '../../../../courses/store'
import { field, note } from '../kit'
import { Label } from '../content/parts'

function Choice({ label, value, options, onChange }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">{options.map(([v, t]) => <label key={v} className="cursor-pointer rounded-full border border-night/12 px-4 py-2 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink has-focus-visible:outline-2"><input type="radio" className="sr-only" name={label} checked={value === v} onChange={() => onChange(v)} />{t}</label>)}</div>
    </fieldset>
  )
}

export default function SettingsStep({ course, content, set }) {
  const { courses } = useCourses()
  const s = content.settings
  const put = (key, value) => set((c) => { c.settings[key] = value })
  const check = (key, text) => <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={s[key]} onChange={(e) => put(key, e.target.checked)} />{text}</label>
  const head = 'font-display text-base font-semibold'
  return (
    <>
      <Card className="space-y-4">
        <h3 className={head}>Access and price</h3>
        <Choice label="Price" value={s.price} onChange={(v) => put('price', v)} options={[['free', 'Free'], ['paid', 'Paid']]} />
        {s.price === 'paid' && <Label text="Price (₹)" hint="Shown only. No payment is collected in this version."><input type="number" min={1} value={s.amount} onChange={(e) => put('amount', e.target.value)} className={`${field} sm:!w-48`} /></Label>}
        <Choice label="Visibility" value={s.visibility} onChange={(v) => put('visibility', v)} options={Object.entries(VISIBILITY)} />
        <p className={note}>{{ public: 'Learners at every participating institution can find it. It is reviewed before it appears.', institution: `Only learners at ${content.instructor.institution} can find it.`, private: 'Not listed in the gallery.' }[s.visibility]}</p>
        <Choice label="Enrolment" value={s.enrolment} onChange={(v) => put('enrolment', v)} options={[['open', 'Open to all who can see it'], ['approval', 'I approve each request']]} />
        <Label text="Access duration"><select value={s.accessDays} onChange={(e) => put('accessDays', Number(e.target.value))} className={`${field} sm:!w-64`}>{[[0, 'No time limit'], [30, '30 days'], [90, '90 days'], [180, '180 days'], [365, '1 year']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Label>
        <Choice label="Availability" value={s.pace} onChange={(v) => put('pace', v)} options={[['self', 'Self-paced'], ['scheduled', 'Scheduled dates']]} />
        {s.pace === 'scheduled' && <div className="grid gap-4 sm:grid-cols-2"><Label text="Opens"><input type="date" value={s.start} onChange={(e) => put('start', e.target.value)} className={field} /></Label><Label text="Closes"><input type="date" min={s.start} value={s.end} onChange={(e) => put('end', e.target.value)} className={field} /></Label></div>}
        <Label text="Learners must first complete"><select value={s.requires} onChange={(e) => put('requires', e.target.value)} className={field}><option value="">No required course</option>{courses.filter((c) => c.id !== course.id && c.listed).map((c) => <option key={c.id} value={c.id}>{c.live.title}</option>)}</select></Label>
      </Card>
      <Card className="space-y-4">
        <h3 className={head}>Completion and certificate</h3>
        {check('certificate', 'Offer a certificate')}
        <Label text="Lessons that must be completed (%)"><input type="number" min={1} max={100} value={s.completion} onChange={(e) => put('completion', Number(e.target.value))} className={`${field} sm:!w-48`} /></Label>
        {check('needPass', 'Every assessment must be passed')}
      </Card>
      <Card className="space-y-3">
        <h3 className={head}>Communication</h3>
        {check('discussions', 'Learners can ask questions on lessons')}
        {check('announcements', 'Show course announcements')}
      </Card>
    </>
  )
}
