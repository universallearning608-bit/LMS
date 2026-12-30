/* Counts, storage, and what was added or used lately. */
import { Card, Progress, ring } from '../../../../components/portal/ui'
import { TYPE_NAMES } from '../../../../assessments/model'
import { COLLECTION_KINDS, KINDS, dateText, isMine, sizeText, sorted } from '../../../../contentbank/model'
import { me } from '../../services/contentBank'
import { tenant } from '../../services/tenant'
import { note } from '../kit'
import { KindIcon } from './parts'

export default function Overview({ bank, actions, go }) {
  const all = [...bank.resources.map((x) => ({ ...x, t: 'r' })), ...bank.questions.map((x) => ({ ...x, t: 'q' })), ...bank.collections.map((x) => ({ ...x, t: 'c' }))]
  const added = sorted(all, 'newest').slice(0, 5)
  const used = sorted(all.filter((x) => x.usedAt), 'used').slice(0, 5)
  const counts = [['My resources', bank.mine.length, 'resources'], ['Questions', bank.questions.length, 'questions'], ['Shared with me', bank.resources.filter((r) => !isMine(r, me)).length, 'shared'], ['Collections', bank.collections.length, 'collections'], ['Archived', bank.archived.length, 'archived']]
  const meter = (label, used, mb) => {
    const percent = Math.min(100, (used / (mb * 1048576)) * 100)
    return (
      <div>
        <p className="mb-1.5 flex justify-between gap-3 text-sm"><span className="font-medium">{label}</span><span className="text-night/55 tabular-nums">{sizeText(used)} of {sizeText(mb * 1048576)}</span></p>
        <Progress value={used ? Math.max(1, percent) : 0} label={`${label} storage used`} />
      </div>
    )
  }
  const rows = (title, list, when, empty) => (
    <Card>
      <h2 className="mb-1 font-display text-base font-semibold">{title}</h2>
      <ul className="divide-y divide-night/6">
        {list.map((x) => (
          <li key={x.t + x.id}><button type="button" onClick={() => actions.open(x.t, x)} className={`flex w-full items-center gap-3 py-2.5 text-left ${ring}`}>
            <KindIcon kind={x.t === 'r' ? x.kind : x.t === 'q' ? 'question' : 'collection'} />
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{x.title ?? x.text}</span><span className="block truncate text-xs text-night/50">{x.t === 'r' ? KINDS[x.kind] : x.t === 'q' ? `Question, ${TYPE_NAMES[x.type].toLowerCase()}` : COLLECTION_KINDS[x.kind]}{isMine(x, me) ? '' : ` · ${x.ownerName}`}</span></span>
            <span className="shrink-0 text-xs text-night/45">{dateText(x[when])}</span>
          </button></li>
        ))}
        {!list.length && <li className={`py-6 ${note}`}>{empty}</li>}
      </ul>
    </Card>
  )
  return (
    <div className="space-y-3">
      <Card className="!p-0">
        <ul className="grid grid-cols-2 divide-night/8 sm:grid-cols-5 sm:divide-x">
          {counts.map(([label, n, view]) => <li key={view}><button type="button" onClick={() => go(view)} className={`w-full px-5 py-4 text-left hover:bg-night/3 ${ring}`}><span className="block font-display text-2xl font-semibold tabular-nums">{n}</span><span className={note}>{label}</span></button></li>)}
        </ul>
      </Card>
      <Card className="grid gap-5 sm:grid-cols-2">
        {meter('Your storage', bank.storage.mine, tenant.storage.educatorMB)}
        {meter(tenant.name, bank.storage.institution, tenant.storage.institutionMB)}
      </Card>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {rows('Recently added', added, 'created', 'Nothing has been added yet.')}
        {rows('Recently used', used, 'usedAt', 'Items you add to a course or examination appear here.')}
      </div>
    </div>
  )
}
