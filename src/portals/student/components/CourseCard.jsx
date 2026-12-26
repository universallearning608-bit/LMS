import { ArrowUpRight, Check, Plus } from 'lucide-react'
import { attendance, percent } from '../data'
import CourseCover from './CourseCover'
import { ring } from './ui'

const chip = 'rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap'

export default function CourseCard({ course, onOpen, onEnrol, joined }) {
  const value = percent(course)
  const done = value === 100
  const low = !course.open && attendance(course) < 75
  return (
    <article className="group relative transition-transform duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none">
      <CourseCover name={course.art} className="flex h-full min-h-72 flex-col rounded-[28px] p-5">
        <div className="flex gap-2">
          <span className={`${chip} bg-white/20`}>{course.code}</span>
          {!course.open && <span className={`${chip} ${low ? 'bg-white text-[#b42318]' : 'bg-white/20'}`}>{attendance(course)}% attendance</span>}
        </div>

        <div className="mt-auto pt-20">
          <h3 className="font-display text-2xl leading-[1.15] font-bold tracking-tight text-balance">{course.name}</h3>
          <p className="mt-1 text-sm text-white/80">{course.teacher}</p>

          <div className="mt-4 flex items-end justify-between gap-3">
            <p className="min-w-0 text-sm">
              <span className="block text-xs text-white/70">{course.open ? `${course.total} modules, starts` : done ? `All ${course.total} modules` : `Up next, ${course.done + 1} of ${course.total}`}</span>
              <span className="block truncate font-semibold">{course.open ? course.starts : done ? 'Completed' : course.next}</span>
            </p>
            {!course.open && <p className="font-display text-3xl leading-none font-bold tabular-nums">{value}<span className="text-base">%</span></p>}
          </div>

          <div className="mt-3 flex items-center gap-3">
            {!course.open && (
              <div role="progressbar" aria-label={`${course.name} progress`} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white" style={{ width: `${value}%` }} />
              </div>
            )}
            {course.open ? (
              <button type="button" disabled={joined} onClick={onEnrol} className={`flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-night disabled:bg-white/25 disabled:text-white ${ring}`}>
                {joined ? <><Check size={16} aria-hidden /> Enrolled</> : <><Plus size={16} aria-hidden /> Enrol</>}
              </button>
            ) : (
              /* the whole card opens the course */
              <button type="button" onClick={onOpen} aria-label={`${done ? 'Review' : 'Continue'} ${course.name}`} className={`grid size-11 shrink-0 place-items-center rounded-full bg-white text-night after:absolute after:inset-0 after:rounded-[28px] ${ring}`}>
                <ArrowUpRight size={20} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </CourseCover>
    </article>
  )
}
