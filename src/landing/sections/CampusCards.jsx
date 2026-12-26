import { Check, FileText, ListChecks, PlayCircle } from 'lucide-react'
import { Card } from './Widgets'

/*
 * Product cards for the "A day on campus" and "Core features" sections. Each screen appears once on the page.
 * All names and figures are sample data.
 */
const title = 'text-[1.65em] font-medium tracking-tight'
const pill = 'rounded-full px-[0.8em] py-[0.25em] text-[0.95em] whitespace-nowrap'
const row = 'flex items-center gap-[1em] rounded-[1em] bg-ink/5 px-[1.1em]'
/* on phones the timetable and approvals sit side by side: the card fills its half, with larger type and less detail */
const half = 'h-full max-sm:*:!h-full max-sm:*:p-[1.1em] max-sm:*:text-[calc(100cqw/18)]'
const Head = ({ children, note, noteClass = '' }) => (
  <div className="flex items-center justify-between gap-[1em]">
    <p className={title}>{children}</p>
    <span className={`rounded-[0.8em] border border-ink/15 bg-ink/6 px-[0.9em] py-[0.4em] text-[1.05em] whitespace-nowrap ${noteClass}`}>{note}</span>
  </div>
)

const periods = [
  ['09:00', 'Data Structures', 'Room 204, Dr. Meera Iyer', 'Done'],
  ['10:00', 'Database Systems Lab', 'Lab 3, Mr. Arun Kumar', 'Now'],
  ['11:15', 'Operating Systems', 'Room 108, Ms. Fatima Khan', 'Next'],
  ['13:30', 'Computer Networks', 'Room 204, Dr. Ravi Menon', 'Later'],
]

export function TimetableCard() {
  return (
    <Card className={half}>
      <Head note="CSE, Semester 5" noteClass="max-sm:hidden">Today's timetable</Head>
      <ul className="mt-[1em] space-y-[0.45em] max-sm:mt-[0.6em] max-sm:space-y-0">
        {periods.map(([time, subject, place, state]) => (
          <li key={time} className={`${row} py-[0.4em] max-sm:flex-col max-sm:items-start max-sm:gap-[0.1em] max-sm:rounded-none max-sm:border-t max-sm:border-ink/10 max-sm:bg-transparent max-sm:px-0 max-sm:py-[0.6em] ${state === 'Now' ? 'ring-1 ring-mint/50 max-sm:border-l-2 max-sm:border-l-mint max-sm:pl-[0.6em] max-sm:ring-0' : ''}`}>
            <span className="w-[3.6em] shrink-0 text-[1.1em] text-ink/60 tabular-nums max-sm:w-auto max-sm:text-[0.9em]">{time}{state === 'Now' && <span className="font-semibold text-mint sm:hidden"> · Now</span>}</span>
            <span className="min-w-0 flex-1 leading-tight max-sm:flex-none">
              <span className="block truncate text-[1.2em] max-sm:text-[1.1em] max-sm:font-medium max-sm:whitespace-normal">{subject}</span>
              <span className="block truncate text-[0.95em] text-ink/45 max-sm:hidden">{place}</span>
            </span>
            <span className={`${pill} max-sm:hidden ${state === 'Now' ? 'bg-mint text-night' : 'bg-ink/8 text-ink/60'}`}>{state}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

const requests = [
  ['Medical leave, 3 days', 'Student, II year ECE'],
  ['Elective change', 'Student, III year CSE'],
  ['Revaluation request', 'Student, II year MECH'],
]

export function ApprovalsCard() {
  return (
    <Card className={half}>
      <Head note="3 waiting" noteClass="max-sm:hidden">Approvals</Head>
      <ul className="mt-[1.3em] space-y-[0.7em] max-sm:mt-[0.6em] max-sm:space-y-0">
        {requests.map(([what, who], i) => (
          <li key={what} className={`${row} py-[1.05em] max-sm:flex-col max-sm:items-start max-sm:gap-[0.5em] max-sm:rounded-none max-sm:border-t max-sm:border-ink/10 max-sm:bg-transparent max-sm:px-0 max-sm:py-[0.85em]`}>
            <span className="min-w-0 flex-1 leading-tight max-sm:flex-none">
              <span className="block truncate text-[1.25em] max-sm:font-medium max-sm:whitespace-normal max-sm:text-[1.1em]">{what}</span>
              <span className="mt-[0.2em] block text-[0.95em] text-ink/45 max-sm:hidden">{who}</span>
            </span>
            {i === 0 ? (
              <span className={`${pill} flex items-center gap-[0.4em] bg-mint/15 text-mint max-sm:bg-transparent max-sm:px-0`}><Check className="size-[1.1em]" />Approved</span>
            ) : (
              <span className={`${pill} border border-ink/20`}>Review</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-[1em] text-[1em] text-ink/45 max-sm:hidden">Every decision is saved with who approved it.</p>
    </Card>
  )
}

/* share of the class that got each question right */
const questions = [82, 74, 91, 38, 66, 79, 58, 87, 44, 71]

export function QuizCard() {
  return (
    <Card>
      <Head note="Auto marked">Unit 3 quiz</Head>
      <p className="mt-[0.4em] text-[1.05em] text-ink/50">Computer Networks, 54 of 60 attempted</p>
      <div className="mt-[1.4em] flex h-[9.5em] items-end gap-[0.7em] max-sm:gap-[1.3em] max-sm:border-b max-sm:border-ink/10">
        {questions.map((right, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end gap-[0.4em]">
            <span className={`rounded-t-[0.4em] ${right < 50 ? 'bg-warning' : 'bg-mint max-sm:bg-mint/80'}`} style={{ height: `${right}%` }} />
            <span className="text-center text-[0.85em] text-ink/45">Q{i + 1}</span>
          </div>
        ))}
      </div>
      <p className="mt-[1.2em] flex items-center gap-[0.6em] rounded-[0.9em] bg-ink/6 px-[1em] py-[0.7em] text-[1.05em]">
        <ListChecks className="size-[1.2em] shrink-0 text-warning" />Questions 4 and 9 need to be taught again
      </p>
    </Card>
  )
}

/* ---- core feature visuals: these fill the coloured cards ---- */

const units = [
  ['Linked lists', '4 videos, 2 notes', 'Published'],
  ['Stacks', '3 videos, 1 quiz', 'Published'],
  ['Trees', '5 videos, 1 assignment', 'Published'],
  ['Graphs', '2 videos', 'Draft'],
  ['Sorting', 'Not started', 'Draft'],
]

export function CourseOutline() {
  return (
    <div aria-hidden className="m-5 mt-auto rounded-2xl bg-bg p-4 max-md:mt-0 max-md:p-3">
      <p className="text-sm font-medium">Data Structures</p>
      <p className="text-xs text-ink/45">5 units, 3 published</p>
      <ol className="mt-4 space-y-2 max-md:mt-2.5 max-md:space-y-1.5">
        {units.map(([name, contents, state], i) => (
          <li key={name} className="flex items-center gap-3 rounded-xl bg-ink/5 p-3 max-md:px-2.5 max-md:py-1.5 max-md:nth-[n+4]:hidden">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint/12 text-mint">
              {state === 'Draft' ? <FileText size={15} /> : <PlayCircle size={15} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px]">Unit {i + 1}: {name}</span>
              <span className="block truncate text-[11px] text-ink/45">{contents}</span>
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] ${state === 'Draft' ? 'bg-ink/8 text-ink/55' : 'bg-mint/15 text-mint'}`}>{state}</span>
          </li>
        ))}
      </ol>
      {/* phones show the first three units, to keep the card short */}
      <p className="mt-2 text-center text-[11px] text-ink/45 md:hidden">+ {units.length - 3} units in draft</p>
    </div>
  )
}

const rubric = [['Correct output', 8, 8], ['Code quality', 5, 6], ['Written explanation', 4, 6]]

export function MarkingCard() {
  return (
    <Card>
      <Head note="17 / 20">Lab record 4</Head>
      <p className="mt-[0.4em] text-[1.05em] text-ink/50">Database Systems, submitted on time</p>
      <ul className="mt-[1em] space-y-[0.75em]">
        {rubric.map(([name, got, of]) => (
          <li key={name}>
            <p className="flex justify-between text-[1.15em]"><span>{name}</span><span className="tabular-nums">{got} / {of}</span></p>
            <div className="mt-[0.5em] flex gap-[0.3em]">
              {Array.from({ length: of }, (_, i) => <span key={i} className={`h-[0.8em] flex-1 rounded-full ${i < got ? 'bg-mint' : 'bg-ink/12'}`} />)}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-[1em] rounded-[0.9em] bg-ink/6 px-[1em] py-[0.7em] text-[1.05em] text-ink/80">"Good queries. Explain your choice of index."</p>
    </Card>
  )
}

const grades = [['O', 6], ['A+', 11], ['A', 17], ['B+', 14], ['B', 8], ['RA', 4]]

export function GradesCard() {
  return (
    <Card>
      <Head note="93% passed">Semester results</Head>
      <p className="mt-[0.4em] text-[1.05em] text-ink/50">Operating Systems, 60 students by grade</p>
      <div className="mt-[1.6em] flex h-[13em] items-end gap-[1.1em]">
        {grades.map(([grade, students]) => (
          <div key={grade} className="flex h-full flex-1 flex-col items-center justify-end gap-[0.5em]">
            <span className="text-[1.05em] tabular-nums">{students}</span>
            <span className={`w-full rounded-t-[0.5em] ${grade === 'RA' ? 'bg-warning' : 'bg-mint'}`} style={{ height: `${(students / 17) * 75}%` }} />
            <span className="text-[1.05em] text-ink/55">{grade}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

const record = [['Courses registered', '6'], ['Internal marks', '42 / 50'], ['Assignments on time', '11 of 12'], ['Arrear subjects', 'None']]

export function StudentRecord() {
  return (
    <div aria-hidden className="self-center rounded-2xl bg-bg p-4 max-md:mx-5 max-md:mb-5 md:-mr-px md:rounded-r-none">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint/20 text-xs font-semibold text-mint">KS</span>
        <span>
          <span className="block text-sm font-medium">Karthik S</span>
          <span className="block text-[11px] text-ink/50">III year CSE, sample student</span>
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {record.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-xl bg-ink/5 px-3 py-2">
            <dt className="text-[11px] text-ink/50">{label}</dt>
            <dd className="text-lg tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
