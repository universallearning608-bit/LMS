/* "Import from Content Bank" inside the course materials editor. */
import { useState } from 'react'
import { Button, Drawer, ring } from '../../../../components/portal/ui'
import { KINDS, fits, isMine, matches, sizeText, sorted } from '../../../../contentbank/model'
import { me, useBank } from '../../services/contentBank'
import { field, link, note } from '../kit'
import { KindIcon } from './parts'

export default function ImportPicker({ type, maxFileMB, onPick, onClose }) {
  const bank = useBank()
  const [query, setQuery] = useState('')
  const [linked, setLinked] = useState(false)
  const list = sorted(bank.resources.filter((r) => fits(r, type) && matches(r, query)), 'newest')
  return (
    <Drawer wide title="Import from Content Bank" onClose={onClose}>
      <div className="space-y-3">
        <input type="search" aria-label="Search the Content Bank" placeholder="Search by title, subject, tag or creator" value={query} onChange={(e) => setQuery(e.target.value)} className={`${field} !mt-0`} />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">How to import</legend>
          {[[false, 'Independent copy'], [true, 'Linked']].map(([v, t]) => <label key={t} className="cursor-pointer rounded-full border border-night/12 px-4 py-2 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink"><input type="radio" name="import" className="sr-only" checked={linked === v} onChange={() => setLinked(v)} />{t}</label>)}
        </fieldset>
        <p className={note}>{linked ? 'Saving a new version in the Content Bank also updates this item.' : 'You can change it here without affecting the library.'} It is not shown to students until you publish it.</p>
        <ul className="divide-y divide-night/8">
          {list.map((r) => {
            const big = r.size > maxFileMB * 1048576
            return (
              <li key={r.id} className="flex items-center gap-3 py-3">
                <KindIcon kind={r.kind} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{r.title}</span><span className="block truncate text-xs text-night/55">{[KINDS[r.kind], r.size ? sizeText(r.size) : '', r.subject, isMine(r, me) ? '' : r.ownerName].filter(Boolean).join(' · ')}{big && ` · over the ${maxFileMB} MB class limit`}</span></span>
                <Button variant="light" disabled={big} className={ring} onClick={() => onPick(r, linked)}>Import</Button>
              </li>
            )
          })}
          {!list.length && <li className={`py-8 text-center ${note}`}>Nothing in the Content Bank can be used here. <a className={link} href="/teacher/content-bank?view=resources">Open the Content Bank</a></li>}
        </ul>
      </div>
    </Drawer>
  )
}
