/* One diary entry read back: in the history, in reports and on paper. */
import { STATUS } from '../../../../teaching/model'

const list = (e, status) => e.topics.filter((t) => t.status === status).map((t) => t.title).join(', ')

/* [label, value, private] for every filled part of an entry */
export const details = (e) => [
  ['Planned', e.topics.filter((t) => t.planned).map((t) => t.title).join(', ')],
  [STATUS.done, list(e, 'done')], [STATUS.partial, list(e, 'partial')], [STATUS.missed, list(e, 'missed')],
  ['Reason', e.reason, true], ['Additional topics', e.extra.join(', ')], ['Summary', e.summary], ['Homework', e.homework], ['Activities', e.activities],
  ['Observations', e.observations, true], ['Engagement', e.engagement, true], ['Private remarks', e.remarks, true], ['Next session', e.next, true],
]

export default function EntryDetails({ entry, withPrivate = true }) {
  return (
    <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 print:grid-cols-2">
      {details(entry).filter(([, value, secret]) => value && (withPrivate || !secret)).map(([label, value, secret]) => (
        <div key={label}><dt className="text-xs text-night/50">{label}{secret && ' (private)'}</dt><dd className="whitespace-pre-line">{value}</dd></div>
      ))}
    </dl>
  )
}
