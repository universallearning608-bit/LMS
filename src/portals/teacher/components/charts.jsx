import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

/* one series at a time, so each bar chart needs no legend: its title says what it shows */
export function Bars({ data, unit = '%', max = 100, height = 220 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="rgb(21 22 26 / 0.08)" />
        <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} interval={0} tickFormatter={(v) => (v.length > 12 ? `${v.slice(0, 11)}…` : v)} />
        <YAxis domain={[0, max]} tickLine={false} axisLine={false} fontSize={11} unit={unit} allowDecimals={false} />
        <Tooltip cursor={{ fill: 'rgb(21 22 26 / 0.05)' }} formatter={(v) => [`${v}${unit}`, 'Value']} />
        <Bar dataKey="value" fill="#23875f" radius={[6, 6, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ScoreChart({ scores }) {
  const bands = [['0-49', 0, 50], ['50-60', 50, 61], ['61-70', 61, 71], ['71-80', 71, 81], ['81-90', 81, 91], ['91-100', 91, 101]]
  return <Bars unit="" max={Math.max(1, scores.length)} height={180} data={bands.map(([name, lo, hi]) => ({ name, value: scores.filter((s) => s >= lo && s < hi).length }))} />
}

/* cumulative curriculum topics, planned against completed */
export function PlanLines({ data, height = 240 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 12, left: -26, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="rgb(21 22 26 / 0.08)" />
        <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line dataKey="planned" name="Planned" stroke="#15161a" strokeDasharray="5 4" strokeWidth={2} dot={false} />
        <Line dataKey="actual" name="Completed" stroke="#23875f" strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
