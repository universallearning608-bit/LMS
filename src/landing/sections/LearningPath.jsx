import { useEffect, useState } from 'react'
import { m, useReducedMotion } from 'framer-motion'
import { Award, BookOpen, FileCheck2, PencilLine, Video } from 'lucide-react'

/* The journey a student takes through one course. */
const steps = [
  ['Course', BookOpen],
  ['Live class', Video],
  ['Assignment', PencilLine],
  ['Exam', FileCheck2],
  ['Certificate', Award],
]

/** Progress walks along the path, pauses on the certificate, then starts again. */
export default function LearningPath() {
  const reduced = useReducedMotion()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (reduced) return undefined
    const id = setInterval(() => setTick((t) => (t + 1) % (steps.length + 1)), 1300)
    return () => clearInterval(id)
  }, [reduced])

  const reached = reduced ? steps.length - 1 : Math.min(tick, steps.length - 1)

  return (
    <m.ol
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.24, duration: 0.6 }}
      aria-label="A student's path through a course"
      className="relative mx-auto grid w-full max-w-3xl grid-cols-5 px-2"
    >
      {/* line from the centre of the first step to the centre of the last */}
      <span aria-hidden className="absolute top-5 right-[calc(10%+0.25rem)] left-[calc(10%+0.25rem)] h-px bg-ink/15">
        <span
          className="block h-full origin-left bg-mint transition-transform duration-700 ease-out"
          style={{ transform: `scaleX(${reached / (steps.length - 1)})` }}
        />
      </span>
      {steps.map(([label, Icon], i) => (
        <li key={label} className="relative flex flex-col items-center gap-2">
          <span
            className={`grid size-10 place-items-center rounded-full border transition duration-500 ease-out ${
              i < reached ? 'border-mint bg-bg text-mint' : i === reached ? 'scale-110 border-mint bg-mint text-night' : 'border-ink/20 bg-bg text-ink/50'
            }`}
          >
            <Icon size={17} strokeWidth={1.75} aria-hidden />
          </span>
          <span className={`text-[11px] font-medium transition-colors duration-500 sm:text-[13px] ${i <= reached ? 'text-ink' : 'text-ink/50'}`}>{label}</span>
        </li>
      ))}
    </m.ol>
  )
}
