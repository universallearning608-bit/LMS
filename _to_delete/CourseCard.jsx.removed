import { ArrowUpRight } from 'lucide-react'
import { percent } from '../data'
import { useMyAttendance } from './myAttendance'
import CourseCover, { colours } from './CourseCover'
import { ring } from './ui'

/* The course being studied now is in full colour; the rest are white with a little of theirs. */
export default function CourseCard({ course, current, onOpen }) {
  const value = course.total ? percent(course) : 0
  const done = value === 100
  const record = useMyAttendance().subjects.find((s) => s.name === course.name)
  const low = record && record.percent < 75
  const [bright, deep] = colours[course.art]
  const soft = current ? 'text-white/75' : 'text-night/50'
  return (
    <article
      className={`relative flex flex-col rounded-3xl p-3.5 transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgb(21_22_26/0.45)] motion-reduce:transition-none ${current ? 'text-white' : 'border border-night/8 bg-white text-night'}`}
      style={current ? { background: `linear-gradient(205deg, ${bright}, ${deep} 75%)` } : undefined}
    >
      <div className="flex items-start gap-3">
        <CourseCover name={course.art} className={`h-11 w-16 ${current ? 'ring-1 ring-white/35' : ''}`} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base leading-snug font-bold tracking-tight">{course.name}</h3>
          <p className={`truncate text-xs ${soft}`}>{course.code}, {course.teacher}</p>
        </div>
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-3 text-xs">
        <span className={soft}>{course.done} of {course.total} modules</span>
        <span className="font-display text-sm font-bold tabular-nums">{value}%</span>
      </div>
      <div role="progressbar" aria-label={`${course.name} progress`} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className={`mt-1.5 h-1.5 overflow-hidden rounded-full ${current ? 'bg-white/25' : 'bg-night/8'}`}>
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: current ? 'white' : bright }} />
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 pt-2.5">
        <div className="min-w-0">
          <p className={`text-xs ${soft}`}>
            {done ? 'Status' : 'Up next'}
            {record && <span className={low ? `ml-2 font-semibold ${current ? 'text-white' : 'text-[#b42318]'}` : 'ml-2'}>{record.percent}% attendance</span>}
          </p>
          <p className="truncate text-sm font-semibold">{done ? 'Completed' : course.next}</p>
        </div>
        {/* the whole card opens the course */}
        <button type="button" onClick={onOpen} aria-label={`${done ? 'Review' : 'Continue'} ${course.name}`} className={`grid size-9 shrink-0 place-items-center rounded-full after:absolute after:inset-0 after:rounded-3xl ${current ? 'bg-white text-night' : 'bg-night text-ink'} ${ring}`}>
          <ArrowUpRight size={18} aria-hidden />
        </button>
      </div>
    </article>
  )
}
