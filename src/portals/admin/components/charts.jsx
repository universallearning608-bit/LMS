import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const COLOURS = ['#2b8fbf', '#15161a', '#23875f', '#c98a1e', '#8d4aa8', '#b3543a']
const grid = <CartesianGrid vertical={false} stroke="rgb(21 22 26 / 0.08)" />
const short = (v) => (v.length > 11 ? `${v.slice(0, 10)}…` : v)

export function Columns({ data, unit = '', max, height = 220 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        {grid}<XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} interval={0} tickFormatter={short} />
        <YAxis domain={[0, max ?? 'auto']} tickLine={false} axisLine={false} fontSize={11} unit={unit} allowDecimals={false} />
        <Tooltip cursor={{ fill: 'rgb(21 22 26 / 0.05)' }} formatter={(v) => [`${v}${unit}`, 'Value']} />
        <Bar isAnimationActive={false} dataKey="value" fill="#2b8fbf" radius={[6, 6, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  )
}
export function Trend({ data, unit = '', max, height = 220 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        {grid}<XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} />
        <YAxis domain={[0, max ?? 'auto']} tickLine={false} axisLine={false} fontSize={11} unit={unit} allowDecimals={false} />
        <Tooltip formatter={(v) => [`${v}${unit}`, 'Value']} />
        <Area isAnimationActive={false} dataKey="value" stroke="#2b8fbf" strokeWidth={2.5} fill="rgb(86 204 242 / 0.18)" dot={{ r: 3 }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
export function Donut({ data, height = 200 }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="min-w-36 flex-1">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart><Pie isAnimationActive={false} data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={2}>{data.map((d, i) => <Cell key={d.name} fill={COLOURS[i % COLOURS.length]} />)}</Pie><Tooltip /></PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-1.5 text-sm">{data.map((d, i) => <li key={d.name} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: COLOURS[i % COLOURS.length] }} />{d.name}<span className="ml-auto pl-3 font-semibold tabular-nums">{d.value}</span></li>)}</ul>
    </div>
  )
}
