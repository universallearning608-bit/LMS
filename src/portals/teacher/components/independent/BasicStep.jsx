import { ImagePlus } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../../components/portal/ui'
import { shrink } from '../../../../assessments/model'
import { CATEGORIES, LANGUAGES, LEVELS } from '../../../../courses/model'
import { Cover } from '../../../../courses/ui'
import { field, link } from '../kit'
import { Add, Area, FileField, Label, Remove } from '../content/parts'

const limits = { maxFileMB: 25, storageMB: 500, modules: [] }

export default function BasicStep({ content, set }) {
  const [skill, setSkill] = useState('')
  const [error, setError] = useState('')
  const put = (key) => (e) => set((c) => { c[key] = e.target.value })
  const who = (key) => (e) => set((c) => { c.instructor[key] = e.target.value })
  const promo = (patch) => set((c) => { c.promo = { ...c.promo, ...patch } })
  const addSkill = () => { const s = skill.trim(); if (s && !content.skills.includes(s)) set((c) => { c.skills.push(s) }); setSkill('') }
  const thumbnail = async (file) => {
    if (!file) return
    setError('')
    try { const url = await shrink(file, 800); set((c) => { c.thumbnail = url }) } catch { setError('That file is not a picture this browser can read.') }
  }
  const head = 'font-display text-base font-semibold'

  return (
    <>
      <Card className="space-y-4">
        <h3 className={head}>The course</h3>
        <Label text="Title"><input value={content.title} maxLength={90} onChange={put('title')} placeholder="Python for Problem Solving" className={field} /></Label>
        <Label text="Subtitle"><input value={content.subtitle} maxLength={120} onChange={put('subtitle')} placeholder="One line on what learners get" className={field} /></Label>
        <Label text="Description" hint={`${content.description.trim().length} characters, at least 40`}><Area rows={5} value={content.description} onChange={put('description')} /></Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Category"><select value={content.category} onChange={(e) => set((c) => { c.category = e.target.value; c.subcategory = '' })} className={field}><option value="">Choose</option>{Object.keys(CATEGORIES).map((x) => <option key={x}>{x}</option>)}</select></Label>
          <Label text="Subcategory"><select value={content.subcategory} disabled={!content.category} onChange={put('subcategory')} className={field}><option value="">Choose</option>{(CATEGORIES[content.category] ?? []).map((x) => <option key={x}>{x}</option>)}</select></Label>
          <Label text="Skill level"><select value={content.level} onChange={put('level')} className={field}>{LEVELS.map((x) => <option key={x}>{x}</option>)}</select></Label>
          <Label text="Language"><select value={content.language} onChange={put('language')} className={field}>{LANGUAGES.map((x) => <option key={x}>{x}</option>)}</select></Label>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className={head}>What learners get</h3>
        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-sm font-medium">Learning objectives</legend>
          {content.objectives.map((o, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label={`Objective ${i + 1}`} value={o} placeholder="By the end, learners can…" onChange={(e) => set((c) => { c.objectives[i] = e.target.value })} className={`${field} !mt-0`} />
              <Remove label={`Remove objective ${i + 1}`} disabled={content.objectives.length === 1} onClick={() => set((c) => { c.objectives.splice(i, 1) })} />
            </div>
          ))}
          <Add onClick={() => set((c) => { c.objectives.push('') })}>Add objective</Add>
        </fieldset>
        <div>
          <p className="text-sm font-medium">Skills students will gain</p>
          <div className="mt-2 flex flex-wrap gap-2">{content.skills.map((s) => <button key={s} type="button" onClick={() => set((c) => { c.skills = c.skills.filter((x) => x !== s) })} aria-label={`Remove ${s}`} className="rounded-full bg-night/6 px-3 py-1.5 text-xs font-medium">{s} ×</button>)}</div>
          <input aria-label="Add a skill" value={skill} placeholder="Type a skill and press Enter" onChange={(e) => setSkill(e.target.value)} onBlur={addSkill} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())} className={field} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Prerequisites"><Area rows={3} value={content.prerequisites} onChange={put('prerequisites')} /></Label>
          <Label text="Intended audience"><Area rows={3} value={content.audience} onChange={put('audience')} /></Label>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className={head}>Thumbnail and introduction video</h3>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Cover content={content} className="rounded-2xl" />
            <label className={`inline-flex cursor-pointer items-center gap-1.5 has-focus-visible:outline-2 ${link}`}><ImagePlus size={14} aria-hidden /> {content.thumbnail ? 'Change thumbnail' : 'Upload a thumbnail'}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { thumbnail(e.target.files[0]); e.target.value = '' }} /></label>
            {content.thumbnail && <button type="button" className={`ml-4 ${link}`} onClick={() => set((c) => { c.thumbnail = '' })}>Use the default cover</button>}
            {error && <p role="alert" className="text-xs font-medium text-[#a4452b]">{error}</p>}
          </div>
          <div className="space-y-3">
            <Label text="Video link (optional)" hint="A YouTube or MP4 link"><input type="url" value={content.promo.url} placeholder="https://" onChange={(e) => promo({ url: e.target.value.trim() })} className={field} /></Label>
            <FileField cls={limits} item={content.promo} set={promo} accept=".mp4,.webm" label="Or upload a short video" />
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className={head}>Instructor profile</h3>
        <p className="text-sm text-night/55">Shown on the course page. Institution: {content.instructor.institution}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Name"><input value={content.instructor.name} onChange={who('name')} className={field} /></Label>
          <Label text="Headline"><input value={content.instructor.headline} onChange={who('headline')} className={field} /></Label>
        </div>
        <Label text="Credentials"><input value={content.instructor.credentials} onChange={who('credentials')} placeholder="Degrees, experience, research" className={field} /></Label>
        <Label text="About you"><Area rows={3} value={content.instructor.bio} onChange={who('bio')} /></Label>
      </Card>
    </>
  )
}
