/* The chart library is only fetched by pages that draw a chart. */
import { Suspense, lazy } from 'react'

const load = (name) => {
  const Chart = lazy(() => import('./charts').then((m) => ({ default: m[name] })))
  return function Lazy(props) {
    return <Suspense fallback={<div role="status" aria-label="Loading chart" className="h-45 animate-pulse rounded-2xl bg-night/5" />}><Chart {...props} /></Suspense>
  }
}
export const Bars = load('Bars')
export const ScoreChart = load('ScoreChart')
export const PlanLines = load('PlanLines')
