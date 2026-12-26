import { Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Drawer, Heading, tones } from '../components/ui'
import { courses, exams, quiz } from '../data'

export default function Exams() {
  const [open, setOpen] = useState(false)
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
      <div>
        <Heading>Upcoming exams</Heading>
        <ul className="space-y-3">
          {exams.map((e) => {
            const c = courses.find((x) => x.id === e.course)
            return (
              <li key={c.id} className={`rounded-3xl p-5 ${tones[c.tone]}`}>
                <p className="font-display text-lg font-semibold tracking-tight">{c.name}</p>
                <p className="text-sm">{e.title}, {e.mins} minutes</p>
                <p className="mt-3 text-sm text-night/65">{e.when}. {e.where}</p>
              </li>
            )
          })}
        </ul>
      </div>
      <Card>
        <Heading>Practice quiz</Heading>
        <p className="text-sm text-night/65">{quiz.length} questions, 3 minutes. Your score does not count towards marks.</p>
        <Button className="mt-4" onClick={() => setOpen(true)}>Start quiz</Button>
      </Card>
      {open && <Quiz onClose={() => setOpen(false)} />}
    </div>
  )
}

function Quiz({ onClose }) {
  const [answers, setAnswers] = useState({})
  const [sent, setSent] = useState(false)
  const [left, setLeft] = useState(180)
  const done = sent || left === 0

  useEffect(() => {
    if (done) return undefined
    const tick = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000)
    return () => clearInterval(tick)
  }, [done])

  return (
    <Drawer title="Practice quiz" onClose={onClose}>
      <p className="flex items-center gap-2 text-sm font-semibold tabular-nums">
        <Clock size={16} aria-hidden />
        {done ? `You scored ${quiz.filter((q, i) => answers[i] === q.answer).length} out of ${quiz.length}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`}
      </p>
      {quiz.map((q, i) => (
        <fieldset key={q.q} disabled={done} className="mt-5">
          <legend className="mb-2 text-sm font-semibold">{i + 1}. {q.q}</legend>
          {q.options.map((option, n) => (
            <label key={option} className={`mb-2 flex items-center gap-3 rounded-2xl border p-3 text-sm ${done && n === q.answer ? 'border-mint-deep bg-mint/25' : 'border-night/10'}`}>
              <input type="radio" name={`q${i}`} checked={answers[i] === n} onChange={() => setAnswers((a) => ({ ...a, [i]: n }))} className="accent-night" /> {option}
            </label>
          ))}
        </fieldset>
      ))}
      <Button className="mt-4 w-full" disabled={done || Object.keys(answers).length < quiz.length} onClick={() => setSent(true)}>Submit answers</Button>
    </Drawer>
  )
}
