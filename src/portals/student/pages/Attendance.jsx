import { Card, Progress } from '../components/ui'
import { attendance, enrolled, overall } from '../data'

export default function Attendance() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="rounded-[28px] bg-night p-6 text-ink">
        <p className="text-sm text-ink/60">Overall this semester</p>
        <p className="mt-1 mb-4 font-display text-5xl font-semibold tracking-tight">{overall}%</p>
        <Progress value={overall} label="Overall attendance" bar="bg-mint" track="bg-white/12" />
      </section>
      {enrolled.map((c) => {
        const value = attendance(c)
        // classes to attend in a row to reach 75%, or classes that can be missed while staying there
        const need = 3 * c.held - 4 * c.attended
        const spare = Math.floor((4 * c.attended) / 3) - c.held
        return (
          <Card key={c.id}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="font-semibold">{c.name}</h2>
              <span className="font-display text-xl font-semibold tabular-nums">{value}%</span>
            </div>
            <Progress value={value} label={`${c.name} attendance`} bar={need > 0 ? 'bg-rotation-2' : 'bg-mint-deep'} />
            <p className="mt-3 text-sm text-night/60">
              {c.attended} of {c.held} classes. {need > 0 ? `Attend the next ${need} to reach 75%.` : spare > 0 ? `You can miss ${spare} and stay above 75%.` : 'Do not miss the next class.'}
            </p>
          </Card>
        )
      })}
    </div>
  )
}
