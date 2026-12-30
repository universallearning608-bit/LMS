/* Kept out of the way until restored or deleted for good. */
import { RotateCcw, Trash2 } from 'lucide-react'
import { TYPE_NAMES } from '../../../../assessments/model'
import { COLLECTION_KINDS, KINDS, dateText } from '../../../../contentbank/model'
import { Card, ring } from '../../../../components/portal/ui'
import { Empty, note } from '../kit'
import { Act, KindIcon, SelectionBar, Tick, useSelection } from './parts'

export default function Archived({ bank, actions }) {
  const selected = useSelection()
  const list = [...bank.archived].sort((a, b) => b.archivedAt.localeCompare(a.archivedAt))
  const picked = list.filter((x) => selected.has(x.t + x.id))
  const each = async (run) => {
    for (const t of ['r', 'q', 'c']) {
      const some = picked.filter((x) => x.t === t)
      if (some.length) await run(t, some)
    }
    selected.clear()
  }
  const what = (x) => (x.t === 'r' ? KINDS[x.kind] : x.t === 'q' ? `Question, ${TYPE_NAMES[x.type].toLowerCase()}` : COLLECTION_KINDS[x.kind])
  return (
    <div>
      <p className={`mb-3 ${note}`}>Archived items are hidden from search, sharing and pickers. Course items already made from them are not affected.</p>
      <SelectionBar count={picked.length} clear={selected.clear}>
        <Act icon={RotateCcw} onClick={() => each((t, some) => actions.restore(some, t))}>Restore</Act>
        <Act icon={Trash2} onClick={() => each((t, some) => actions.destroy(t, some))}>Delete permanently</Act>
      </SelectionBar>
      {list.length > 0 ? (
        <Card className="!p-0">
          <ul className="divide-y divide-night/6">
            {list.map((x) => (
              <li key={x.t + x.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Tick label={`Select ${x.title ?? x.text}`} checked={selected.has(x.t + x.id)} onChange={() => selected.flip(x.t + x.id)} />
                <KindIcon kind={x.t === 'r' ? x.kind : x.t === 'q' ? 'question' : 'collection'} />
                <button type="button" onClick={() => actions.open(x.t, x)} className={`min-w-0 flex-1 basis-40 text-left ${ring}`}>
                  <span className="block truncate text-sm font-semibold">{x.title ?? x.text}</span>
                  <span className="block text-xs text-night/55">{what(x)}, archived {dateText(x.archivedAt)}</span>
                </button>
                <button type="button" className="text-sm font-medium underline underline-offset-4" onClick={() => actions.restore([x], x.t)}>Restore</button>
                <button type="button" className="text-sm font-medium text-[#a4452b] underline underline-offset-4" onClick={() => actions.destroy(x.t, [x])}>Delete</button>
              </li>
            ))}
          </ul>
        </Card>
      ) : <Empty>Nothing is archived.</Empty>}
    </div>
  )
}
