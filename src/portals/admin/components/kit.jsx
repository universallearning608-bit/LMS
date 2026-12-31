import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Heading, ring } from '../../../components/portal/ui'
import { Chip, Empty, note } from '../../teacher/components/kit'
import { csv, download, xlsx } from '../../teacher/lib/office'
import { toast } from '../../teacher/services/notify'

export const Toolbar = ({ children }) => <div className="flex flex-wrap items-center gap-2 print:hidden">{children}</div>
export const Spacer = () => <span className="grow" />
export const Intro = ({ children }) => <p className={note}>{children}</p>
export const Panel = ({ title, href, link, className = '', children }) => <Card className={`min-w-0 ${className}`}><Heading href={href} link={link}>{title}</Heading>{children}</Card>

export const STATUS = { active: 'good', published: 'good', current: 'good', Published: 'good', Completed: 'plain', completed: 'plain', Upcoming: 'warn', upcoming: 'warn', invited: 'warn', Draft: 'warn', draft: 'warn', scheduled: 'warn', Ongoing: 'good', inactive: 'bad', archived: 'plain', Missing: 'bad' }
export const Status = ({ value }) => <Chip tone={STATUS[value] ?? 'plain'}>{value[0].toUpperCase() + value.slice(1)}</Chip>
export const pct = (v) => (v == null ? '-' : `${v}%`)

export function Exports({ name, head, rows, label = '' }) {
  const save = (kind) => {
    download(`${name}.${kind}`, (kind === 'csv' ? csv : xlsx)([head, ...rows]))
    toast(`Downloaded ${rows.length} row${rows.length === 1 ? '' : 's'} of sample data`)
  }
  return <>{['csv', 'xlsx'].map((k) => <Button key={k} variant="light" disabled={!rows.length} onClick={() => save(k)}><Download size={15} aria-hidden />{label}{k === 'csv' ? 'CSV' : 'Excel'}</Button>)}</>
}

/* columns: [heading, row -> cell, row -> sort value (optional)] */
export function DataTable({ columns, rows, keyOf = (r) => r.id, empty = 'No records match.', size = 10 }) {
  const [by, setBy] = useState(null)
  const [page, setPage] = useState(0)
  if (!rows.length) return <Empty>{empty}</Empty>
  const value = by && columns[by[0]][2]
  const sorted = value ? [...rows].sort((a, b) => String(value(a) ?? '').localeCompare(String(value(b) ?? ''), undefined, { numeric: true }) * by[1]) : rows
  const pages = Math.ceil(rows.length / size)
  const at = Math.min(page, pages - 1)
  return (
    <Card className="!p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead><tr className="border-b border-night/8 text-night/50">{columns.map(([h, , sort], i) => (
            <th key={h} scope="col" aria-sort={by?.[0] === i ? (by[1] > 0 ? 'ascending' : 'descending') : undefined} className="px-4 py-3 font-medium whitespace-nowrap">
              {sort ? <button type="button" onClick={() => setBy(by?.[0] === i ? [i, -by[1]] : [i, 1])} className={`inline-flex items-center gap-1 font-medium hover:text-night ${ring}`}>{h}{by?.[0] === i && (by[1] > 0 ? <ArrowUp size={13} aria-hidden /> : <ArrowDown size={13} aria-hidden />)}</button> : h}
            </th>
          ))}</tr></thead>
          <tbody className="divide-y divide-night/6">
            {sorted.slice(at * size, (at + 1) * size).map((r) => <tr key={keyOf(r)} className="hover:bg-night/[0.02]">{columns.map(([h, cell]) => <td key={h} className="px-4 py-3 align-middle">{cell(r)}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-night/8 px-4 py-2 text-sm text-night/55">
        <span>{rows.length} record{rows.length === 1 ? '' : 's'}</span>
        {pages > 1 && <span className="flex items-center gap-1">
          <Button variant="light" className="!size-9 !px-0" aria-label="Previous page" disabled={!at} onClick={() => setPage(at - 1)}><ChevronLeft size={16} aria-hidden /></Button>
          <span className="px-1 tabular-nums">{at + 1} of {pages}</span>
          <Button variant="light" className="!size-9 !px-0" aria-label="Next page" disabled={at === pages - 1} onClick={() => setPage(at + 1)}><ChevronRight size={16} aria-hidden /></Button>
        </span>}
      </div>
    </Card>
  )
}

export function Avatar({ name, photo, size = 'size-9' }) {
  return photo ? <img src={photo} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
    : <span aria-hidden className={`${size} grid shrink-0 place-items-center rounded-full bg-rotation-3/25 font-display text-xs font-semibold`}>{name.replace(/^(Dr|Prof|Ms|Mr)\.\s/, '').split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
}
export const Person = ({ name, sub, photo, href }) => (
  <span className="flex items-center gap-3"><Avatar name={name} photo={photo} /><span className="min-w-0">
    {href ? <a href={href} className={`block font-medium whitespace-nowrap hover:underline ${ring}`}>{name}</a> : <span className="block font-medium whitespace-nowrap">{name}</span>}
    {sub && <span className="block text-xs text-night/50">{sub}</span>}
  </span></span>
)
export const Facts = ({ items }) => <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{items.map(([k, v]) => <div key={k}><dt className="text-xs text-night/50">{k}</dt><dd className="text-sm font-medium break-words">{v || '-'}</dd></div>)}</dl>
export const Meter = ({ value, tone = 'bg-night' }) => <span className="flex items-center gap-2"><span className="h-1.5 w-20 overflow-hidden rounded-full bg-night/10"><span className={`block h-full rounded-full ${tone}`} style={{ width: `${value ?? 0}%` }} /></span><span className="w-9 text-xs tabular-nums">{pct(value)}</span></span>
export const query = () => new URLSearchParams(window.location.search)
export const options = (list, all) => [...(all ? [['', all]] : []), ...list.map((x) => [x, x])]
export const unique = (list) => [...new Set(list.filter(Boolean))].sort()
