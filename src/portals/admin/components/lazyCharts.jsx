import { Suspense, lazy } from 'react'
import { Empty } from '../../teacher/components/kit'

const load = (name) => {
  const Chart = lazy(() => import('./charts').then((m) => ({ default: m[name] })))
  return function Lazy(props) {
    if (!props.data.some((d) => d.value)) return <Empty>No data for this selection yet.</Empty>
    return <Suspense fallback={<div role="status" aria-label="Loading chart" className="h-52 animate-pulse rounded-2xl bg-night/5" />}><Chart {...props} /></Suspense>
  }
}
export const Columns = load('Columns')
export const Trend = load('Trend')
export const Donut = load('Donut')
