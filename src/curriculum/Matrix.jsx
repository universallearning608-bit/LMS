/* The CLO to PO/PSO mapping table. Editable when onSet(cloId, targetId, level) is given. */
import { ring } from '../components/portal/ui'
import { STRENGTH } from './obe'

const shade = ['', 'bg-[color-mix(in_srgb,var(--color-mint)_22%,white)]', 'bg-[color-mix(in_srgb,var(--color-mint)_50%,white)]', 'bg-mint']

export default function Matrix({ clos, targets, map, onSet }) {
  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-night/10">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-night/10 text-night/55">
              <th scope="col" className="sticky left-0 z-[1] min-w-16 bg-white px-3 py-2 text-left font-medium">CLO</th>
              {targets.map((t) => <th key={t.id} scope="col" title={t.text} className={`min-w-14 px-1 py-2 font-medium whitespace-nowrap ${t.kind === 'pso' ? 'bg-night/4' : ''}`}>{t.code}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-night/8">
            {clos.map((c) => (
              <tr key={c.id}>
                <th scope="row" title={c.text} className="sticky left-0 z-[1] bg-white px-3 py-1.5 text-left font-semibold whitespace-nowrap">{c.code}</th>
                {targets.map((t) => {
                  const level = map[c.id]?.[t.id] ?? 0
                  return (
                    <td key={t.id} className="p-1 text-center">
                      {onSet ? (
                        <select aria-label={`${c.code} to ${t.code}`} title={`${c.code} to ${t.code}: ${STRENGTH[level]}`} value={level} onChange={(e) => onSet(c.id, t.id, Number(e.target.value))} className={`h-9 w-12 cursor-pointer appearance-none rounded-xl border border-night/12 text-center [text-align-last:center] tabular-nums ${level ? `font-semibold ${shade[level]}` : 'bg-white text-night/35'} ${ring}`}>
                          {STRENGTH.map((name, v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      ) : <span title={STRENGTH[level]} className={`grid h-8 place-items-center rounded-xl tabular-nums ${level ? `font-semibold ${shade[level]}` : 'text-night/30'}`}>{level || '·'}</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-night/50">3 High, 2 Medium, 1 Low, 0 No mapping. Hold the pointer over a code to read it.</p>
    </div>
  )
}
