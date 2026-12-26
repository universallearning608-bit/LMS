import { useEffect, useRef, useState } from 'react'
import { Award, BarChart3, CalendarDays, Check, ClipboardList, FileText, MessagesSquare, PlayCircle, Play, TrendingUp, UserCheck, Video } from 'lucide-react'

const PER_COLUMN = 8

// only as many columns as the screen can show: every extra one is a large layer for the GPU to hold
const columnsFor = (width) => Math.min(13, Math.ceil(width / (width >= 768 ? 224 : 176)) + 3)

/* Sample screens from one school day. Every name and figure here is made up. */
const title = (text) => <p className="truncate text-[13px] font-semibold text-ink">{text}</p>
const note = (text) => <p className="truncate text-[11px] text-ink/50">{text}</p>
const bar = (value) => (
  <div className="h-1 rounded-full bg-ink/10"><div className="h-full rounded-full bg-mint-deep" style={{ width: `${value}%` }} /></div>
)
const rows = (list) => (
  <ul>
    {list.map(([left, right, tone = 'text-ink/55']) => (
      <li key={left} className="flex items-center justify-between gap-2 border-t border-ink/8 py-[5px] text-[11px] first:border-0">
        <span className="truncate text-ink/85">{left}</span>
        <span className={`shrink-0 font-medium tabular-nums ${tone}`}>{right}</span>
      </li>
    ))}
  </ul>
)

const lesson = ({ name, about, length, done }) => (
  <>
    <div className="relative mb-2.5 grid h-16 place-items-center rounded-lg bg-ink/6">
      <span className="grid size-8 place-items-center rounded-full bg-mint-deep text-night"><Play size={13} fill="currentColor" /></span>
      <span className="absolute right-1.5 bottom-1.5 rounded bg-bg/80 px-1.5 text-[10px] text-ink/80 tabular-nums">{length}</span>
    </div>
    {title(name)}
    {note(about)}
    <div className="mt-2">{bar(done)}</div>
  </>
)

const live = ({ name, host, people, joined }) => (
  <>
    {title(name)}
    {note(host)}
    <div className="mt-2 grid grid-cols-3 gap-1.5">
      {people.map((initials, i) => (
        <span key={initials} className={`grid h-8 place-items-center rounded-md text-[11px] font-semibold ${i === 0 ? 'bg-mint-deep/20 text-mint ring-1 ring-mint-deep' : 'bg-ink/7 text-ink/60'}`}>{initials}</span>
      ))}
    </div>
    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink/50"><span className="size-1.5 rounded-full bg-danger" />{joined}</p>
  </>
)

const quiz = ({ question, options, answer }) => (
  <>
    <p className="mb-2 line-clamp-2 text-xs leading-snug font-semibold">{question}</p>
    <div className="space-y-1">
      {options.map((option, i) => (
        <div key={option} className={`flex items-center justify-between rounded-md border px-2 py-[3px] text-[11px] ${i === answer ? 'border-mint-deep bg-mint-deep/15 text-ink' : 'border-ink/10 text-ink/60'}`}>
          {option}
          {i === answer && <Check size={11} strokeWidth={3} className="text-mint" />}
        </div>
      ))}
    </div>
  </>
)

const assignment = ({ name, due, submitted, total, late }) => (
  <>
    {title(name)}
    {note(due)}
    <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums">{submitted}<span className="text-sm text-ink/40"> / {total} submitted</span></p>
    <div className="mt-2">{bar((submitted / total) * 100)}</div>
    <p className="mt-2.5 text-[11px] text-warning">{late}</p>
  </>
)

const STATUS = { Present: 'text-mint-deep', Late: 'text-warning', Absent: 'text-danger' }
const attendance = (roll) => rows(roll.map(([name, status]) => [name, status, STATUS[status]]))

const progress = ({ name, units }) => (
  <>
    {title(name)}
    <div className="mt-3 space-y-2.5">
      {units.map(([unit, value]) => (
        <div key={unit}>
          <p className="mb-1 flex justify-between text-[11px] text-ink/70"><span>{unit}</span><span className="tabular-nums">{value}%</span></p>
          {bar(value)}
        </div>
      ))}
    </div>
  </>
)

const certificate = ({ student, course, id }) => (
  <div className="flex h-32 flex-col items-center justify-center rounded-lg border border-mint-deep/40 px-2 text-center">
    <p className="text-[10px] text-ink/50">Certificate of completion</p>
    <p className="mt-1 font-display text-xl leading-tight">{student}</p>
    <p className="text-[11px] font-medium text-mint">{course}</p>
    <p className="mt-2 text-[10px] text-ink/40 tabular-nums">{id}</p>
  </div>
)

const timetable = (periods) => (
  <ul className="space-y-1.5">
    {periods.map(([time, subject, room], i) => (
      <li key={time} className={`flex gap-2.5 rounded-md border-l-2 py-1 pl-2 ${i === 0 ? 'border-mint-deep bg-mint-deep/10' : 'border-ink/15'}`}>
        <span className="w-9 shrink-0 text-[11px] text-ink/50 tabular-nums">{time}</span>
        <span className="truncate text-[11px] font-medium">{subject}<span className="block text-[10px] font-normal text-ink/45">{room}</span></span>
      </li>
    ))}
  </ul>
)

const results = ({ exam, marks }) => (
  <>
    {title(exam)}
    <div className="mt-2">{rows(marks.map(([subject, mark]) => [subject, `${mark} / 100`]))}</div>
  </>
)

const discussion = ({ asker, question, replier, reply }) => (
  <div className="space-y-2 text-[11px] leading-snug">
    <div className="w-11/12 rounded-lg rounded-bl-none bg-ink/7 p-2">
      <p className="font-semibold">{asker}</p>
      <p className="line-clamp-2 text-ink/65">{question}</p>
    </div>
    <div className="ml-auto w-11/12 rounded-lg rounded-br-none border border-mint-deep/30 bg-mint-deep/12 p-2">
      <p className="font-semibold text-mint">{replier}</p>
      <p className="line-clamp-2 text-ink/75">{reply}</p>
    </div>
  </div>
)

// Each kind has three versions, so neighbouring columns never show the same screen.
const KINDS = [
  ['Video lesson', PlayCircle, lesson, [
    { name: 'Newton’s second law', about: 'Physics XI · Lesson 4 of 12', length: '12:40', done: 65 },
    { name: 'Quadratic equations', about: 'Mathematics X · Lesson 7 of 15', length: '18:05', done: 40 },
    { name: 'Cell structure', about: 'Biology XI · Lesson 2 of 10', length: '09:32', done: 85 },
  ]],
  ['Live class', Video, live, [
    { name: 'Organic chemistry', host: 'Dr. Meera Iyer', people: ['MI', 'AS', 'RK', 'PN', 'SD', 'VT'], joined: '36 joined' },
    { name: 'Data structures', host: 'Prof. Arjun Rao', people: ['AR', 'NK', 'IS', 'DM', 'FA', 'KJ'], joined: '52 joined' },
    { name: 'English literature', host: 'Ms. Sara Thomas', people: ['ST', 'HG', 'ZA', 'MP', 'LB', 'RV'], joined: '29 joined' },
  ]],
  ['Quiz', ClipboardList, quiz, [
    { question: 'What is the SI unit of force?', options: ['Joule', 'Newton', 'Watt'], answer: 1 },
    { question: 'Which organelle releases energy in a cell?', options: ['Mitochondrion', 'Ribosome', 'Nucleus'], answer: 0 },
    { question: 'Time complexity of binary search?', options: ['O(n)', 'O(n log n)', 'O(log n)'], answer: 2 },
  ]],
  ['Assignment', FileText, assignment, [
    { name: 'Lab report: friction', due: 'Due Friday, 5:00 PM', submitted: 31, total: 38, late: '2 marked late' },
    { name: 'Problem set 4', due: 'Due Monday, 9:00 AM', submitted: 24, total: 40, late: '16 still to submit' },
    { name: 'Essay: first draft', due: 'Closed yesterday', submitted: 35, total: 36, late: '1 marked late' },
  ]],
  ['Attendance', UserCheck, attendance, [
    [['Aarav Sharma', 'Present'], ['Diya Patel', 'Present'], ['Kabir Singh', 'Late'], ['Ananya Nair', 'Present'], ['Rohan Das', 'Absent']],
    [['Ishita Menon', 'Present'], ['Vivaan Gupta', 'Present'], ['Sana Sheikh', 'Present'], ['Aditya Joshi', 'Late'], ['Neha Reddy', 'Present']],
    [['Farhan Ali', 'Present'], ['Priya Iyer', 'Absent'], ['Dev Malhotra', 'Present'], ['Tara Bose', 'Present'], ['Arnav Kulkarni', 'Present']],
  ]],
  ['Progress', TrendingUp, progress, [
    { name: 'Physics XI', units: [['Motion', 100], ['Forces', 72], ['Energy', 30]] },
    { name: 'Mathematics X', units: [['Algebra', 88], ['Geometry', 54], ['Statistics', 12]] },
    { name: 'Computer Science XII', units: [['Python', 95], ['Databases', 61], ['Networks', 24]] },
  ]],
  ['Certificate', Award, certificate, [
    { student: 'Aarav Sharma', course: 'Python Programming', id: 'LRN-2026-0412' },
    { student: 'Diya Patel', course: 'Spoken English', id: 'LRN-2026-0587' },
    { student: 'Kabir Singh', course: 'Data Analysis', id: 'LRN-2026-0633' },
  ]],
  ['Timetable', CalendarDays, timetable, [
    [['09:00', 'Physics', 'Lab 2'], ['10:00', 'Mathematics', 'Room 14'], ['11:15', 'English', 'Room 8']],
    [['08:30', 'Chemistry', 'Lab 1'], ['09:30', 'Biology', 'Room 6'], ['10:45', 'Computer Science', 'Lab 3']],
    [['12:00', 'Economics', 'Room 11'], ['01:30', 'Accountancy', 'Room 12'], ['02:30', 'Library', 'Block B']],
  ]],
  ['Results', BarChart3, results, [
    { exam: 'Mid-term · XI-B', marks: [['Physics', 86], ['Mathematics', 92], ['Chemistry', 78]] },
    { exam: 'Unit test 2 · X-A', marks: [['English', 81], ['Science', 74], ['Social studies', 88]] },
    { exam: 'Term 1 · XII-C', marks: [['Accountancy', 90], ['Economics', 83], ['Business studies', 79]] },
  ]],
  ['Discussion', MessagesSquare, discussion, [
    { asker: 'Ananya', question: 'Does friction depend on the contact area?', replier: 'Dr. Iyer', reply: 'Not for dry surfaces. Test it in Friday’s lab.' },
    { asker: 'Rohan', question: 'Can we use recursion in question 3?', replier: 'Prof. Rao', reply: 'Yes, but state the base case clearly.' },
    { asker: 'Sana', question: 'Is chapter 5 part of the unit test?', replier: 'Ms. Thomas', reply: 'Only the first two sections.' },
  ]],
]

function Tile({ index, version }) {
  const [label, Icon, screen, versions] = KINDS[index % KINDS.length]
  return (
    <div className="pb-4">
      <div className="h-52 overflow-hidden rounded-2xl border border-ink/15 bg-night p-4 text-ink max-md:border-ink/30 max-md:bg-[#1d2027]">
        <p className="mb-3 flex items-center gap-2 border-b border-ink/8 pb-2 text-[11px] font-medium text-ink/55">
          <Icon size={14} strokeWidth={1.8} className="text-mint-deep" />
          {label}
        </p>
        {screen(versions[version % versions.length])}
      </div>
    </div>
  )
}

/**
 * A wall of LMS screens, tilted away from the reader and drifting in alternate directions.
 * Darkened behind the headline so the text stays clear. CSS animation only.
 */
export default function CourseWall() {
  const ref = useRef(null)
  const [columns, setColumns] = useState(() => columnsFor(window.innerWidth))

  // the drift rests only while the wall is off screen
  useEffect(() => {
    const wall = ref.current
    const onResize = () => setColumns(columnsFor(window.innerWidth))
    const onScreen = new IntersectionObserver(([entry]) => wall.toggleAttribute('data-still', !entry.isIntersecting))
    onScreen.observe(wall)
    window.addEventListener('resize', onResize)
    return () => {
      onScreen.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden className="group/wall pointer-events-none absolute inset-0 overflow-hidden select-none [contain:strict]">
      <div className="absolute top-[-22%] left-1/2 flex w-max origin-center gap-4 opacity-100 [transform:translateX(-50%)_perspective(1600px)_rotateX(22deg)_rotateZ(-9deg)]">
        {Array.from({ length: columns }, (_, column) => {
          const list = Array.from({ length: PER_COLUMN }, (_, row) => column * 3 + row)
          return (
            <div key={column} className="w-40 shrink-0 md:w-52">
              <div
                className="animate-wall group-data-still/wall:[animation-play-state:paused] motion-reduce:animate-none"
                style={{ animationDuration: `${80 + (column % 3) * 20}s`, animationDirection: column % 2 ? 'reverse' : 'normal' }}
              >
                {/* the list twice over, so the loop has no seam */}
                {[...list, ...list].map((index, i) => (
                  <Tile key={i} index={index} version={column} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {/* calm patch behind the text, soft edge at the top, depth towards the cards */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_130%_32%_at_50%_53%,var(--color-bg)_45%,color-mix(in_srgb,var(--color-bg)_78%,transparent)_70%,transparent_100%)] md:bg-[radial-gradient(ellipse_54%_38%_at_50%_40%,var(--color-bg)_35%,color-mix(in_srgb,var(--color-bg)_80%,transparent)_65%,transparent_100%)]" />
      <div className="absolute inset-0 bg-linear-to-b from-bg/70 via-transparent via-30% to-bg/50 max-md:from-bg/55 max-md:via-12% max-md:to-bg/20" />
    </div>
  )
}
