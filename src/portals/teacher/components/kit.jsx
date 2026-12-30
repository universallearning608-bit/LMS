/* Small pieces used across the faculty pages. */
import { useState } from 'react'
import { Button, Card, Drawer, ring } from '../../../components/portal/ui'

export const field = `mt-1.5 h-11 w-full rounded-2xl border border-night/12 bg-white px-4 text-sm text-night aria-invalid:border-rotation-2 ${ring}`
export const link = `text-sm font-medium text-night/70 underline underline-offset-4 hover:text-night ${ring}`
export const note = 'text-sm text-night/55'
const chips = { good: 'bg-success/25', warn: 'bg-warning/25', bad: 'bg-danger/30', plain: 'bg-night/6' }

export const Chip = ({ tone = 'plain', children }) => <span className={`inline-block shrink-0 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${chips[tone]}`}>{children}</span>
export const Empty = ({ children }) => <p className="rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55">{children}</p>
export const Bar = ({ children }) => <div className="mb-4 flex flex-wrap items-center justify-end gap-2">{children}</div>
export const Stats = ({ items }) => (
  <dl className={`grid grid-cols-2 gap-3 ${items.length === 5 ? 'md:grid-cols-5' : 'lg:grid-cols-4'}`}>
    {items.map(([label, value]) => (
      <div key={label} className="flex flex-col-reverse rounded-3xl border border-night/6 bg-white p-4 sm:p-5">
        <dt className={note}>{label}</dt>
        <dd className="font-display text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
      </div>
    ))}
  </dl>
)

/* Give a row a `sort` array (one plain value per column) to make those columns sortable. */
export function Table({ head, rows, empty = 'Nothing here yet.' }) {
  const [by, setBy] = useState(null) // [column, 1 | -1]
  if (!rows.length) return <Empty>{empty}</Empty>
  const sorted = by ? [...rows].sort((x, y) => String(x.sort[by[0]] ?? '').localeCompare(String(y.sort[by[0]] ?? ''), undefined, { numeric: true }) * by[1]) : rows
  return (
    <Card className="overflow-x-auto !p-0">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead><tr className="border-b border-night/8 text-night/50">{head.map((h, i) => {
          const can = rows[0].sort?.[i] !== undefined
          return (
            <th key={i} scope="col" aria-sort={by?.[0] === i ? (by[1] > 0 ? 'ascending' : 'descending') : undefined} className="px-4 py-3 font-medium">
              {can ? <button type="button" onClick={() => setBy(by?.[0] === i ? [i, -by[1]] : [i, 1])} className={`font-medium hover:text-night ${ring}`}>{h}{by?.[0] === i && (by[1] > 0 ? ' ↑' : ' ↓')}</button> : h}
            </th>
          )
        })}</tr></thead>
        <tbody className="divide-y divide-night/6">
          {sorted.map(({ key, cells }) => <tr key={key}>{cells.map((c, i) => <td key={i} className="px-4 py-3 align-middle">{c}</td>)}</tr>)}
        </tbody>
      </table>
    </Card>
  )
}

export const Search = ({ value, onChange, label = 'Search' }) => <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} !mt-0 max-w-60`} />
export const Pick = ({ label, value, onChange, options }) => <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} !mt-0 !w-auto max-w-full`}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>

/* A form in a side panel. The submit button stays off until every field is valid; errors sit under fields.
   fields: {name, label, type, options, required, min, max, hint, check(value, all) -> message} */
export function FormDrawer({ title, fields, initial = {}, submit = 'Save', onSubmit, onClose, children, wrap: Wrap = Drawer }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? (f.type === 'checkbox' ? false : f.type === 'multi' || f.type === 'files' ? [] : f.type === 'select' ? f.options[0]?.[0] ?? '' : '')])))
  const [left, setLeft] = useState({})
  const hidden = (f) => f.type === 'heading' || (f.show && !f.show(values))
  const error = (f) => {
    if (hidden(f)) return ''
    const v = values[f.name]
    if (f.type === 'files') return v.some((x) => x.size > 25 * 1048576) ? 'Each file must be 25 MB or less.' : ''
    if (f.required && String(v).trim() === '') return 'This is needed.'
    if (String(v) !== '') {
      if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'Enter a valid email address.'
      if (f.type === 'url' && !/^https?:\/\/\S+$/i.test(v)) return 'Start the link with http:// or https://'
      if (f.type === 'number' && (f.min != null && +v < f.min || f.max != null && +v > f.max)) return `Enter a number from ${f.min} to ${f.max ?? 'any'}.`
    }
    return f.check?.(v, values) || ''
  }
  const valid = fields.every((f) => !error(f))
  const send = (e) => {
    e.preventDefault()
    if (!valid) return
    onSubmit(Object.fromEntries(fields.filter((f) => f.type !== 'heading').map((f) => [f.name, hidden(f) ? (f.type === 'multi' ? [] : '') : f.type === 'number' ? Number(values[f.name]) : typeof values[f.name] === 'string' ? values[f.name].trim() : values[f.name]])))
    onClose()
  }
  return (
    <Wrap title={title} onClose={onClose}>
      <form noValidate onSubmit={send} className="space-y-4">
        {fields.map((f) => {
          const set = (value) => setValues((v) => ({ ...v, [f.name]: value }))
          if (f.type === 'heading') return <h3 key={f.name} className="border-b border-night/10 pt-2 pb-1 font-display text-base font-semibold">{f.label}</h3>
          if (hidden(f)) return null
          const bad = (left[f.name] || (f.check && String(values[f.name]) !== '')) && error(f)
          const props = { id: `f-${f.name}`, value: values[f.name], onChange: (e) => set(e.target.value), onBlur: () => setLeft((l) => ({ ...l, [f.name]: true })), 'aria-invalid': Boolean(bad), className: field }
          if (f.type === 'checkbox') return (
            <label key={f.name} className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={values[f.name]} onChange={(e) => set(e.target.checked)} />{f.label}</label>
          )
          if (f.type === 'multi') return (
            <fieldset key={f.name}>
              <legend className="text-sm font-medium">{f.label}</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">{f.options.map(([v, t]) => (
                <label key={v} className="flex cursor-pointer items-center gap-2 rounded-full border border-night/12 px-3 py-2 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink">
                  <input type="checkbox" className="size-3.5 accent-mint" checked={values[f.name].includes(v)} onChange={(e) => { set(e.target.checked ? [...values[f.name], v] : values[f.name].filter((x) => x !== v)); setLeft((l) => ({ ...l, [f.name]: true })) }} />{t}
                </label>
              ))}</div>
              {left[f.name] && error(f) ? <p className="mt-1 text-xs font-medium text-[#a4452b]">{error(f)}</p> : f.hint && <p className="mt-1 text-xs text-night/50">{f.hint}</p>}
            </fieldset>
          )
          if (f.type === 'files') return (
            <div key={f.name}>
              <label htmlFor={props.id} className="text-sm font-medium">{f.label}</label>
              <input id={props.id} type="file" multiple onChange={(e) => { set([...e.target.files]); setLeft((l) => ({ ...l, [f.name]: true })) }} className="mt-2 block w-full text-sm" />
              {error(f) ? <p className="mt-1 text-xs font-medium text-[#a4452b]">{error(f)}</p> : f.hint && <p className="mt-1 text-xs text-night/50">{f.hint}</p>}
            </div>
          )
          return (
            <div key={f.name}>
              <label htmlFor={props.id} className="text-sm font-medium">{f.label}</label>
              {f.type === 'select' ? <select {...props}>{f.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                : f.type === 'textarea' ? <textarea {...props} rows={4} className={`${field} !h-auto py-3`} />
                  : <input {...props} type={f.type ?? 'text'} min={f.min} max={f.max} />}
              {bad ? <p className="mt-1 text-xs font-medium text-[#a4452b]">{bad}</p> : f.hint && <p className="mt-1 text-xs text-night/50">{f.hint}</p>}
            </div>
          )
        })}
        {children}
        <Button type="submit" className="w-full" disabled={!valid}>{submit}</Button>
      </form>
    </Wrap>
  )
}

/* number box that saves when you leave it, so typing is not interrupted */
export function MarkInput({ value, max, label, onSave, live = false }) {
  const [draft, setDraft] = useState(null)
  const shown = draft ?? value ?? ''
  const bad = shown !== '' && (Number.isNaN(+shown) || +shown < 0 || +shown > max)
  const commit = () => {
    if (draft != null && !bad) { const next = draft === '' ? null : +draft; if (next !== (value ?? null)) onSave(next) }
    setDraft(null)
  }
  return <input type="number" min={0} max={max} aria-label={label} aria-invalid={bad} value={shown} onChange={(e) => { const v = e.target.value; setDraft(v); if (live && v !== '' && +v >= 0 && +v <= max) onSave(+v) }} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className={`h-9 w-20 rounded-xl border border-night/12 bg-white px-3 text-sm tabular-nums aria-invalid:border-rotation-2 ${ring}`} />
}
