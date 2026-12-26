import { BadgeCheck, Check, Video } from 'lucide-react'
import SectionHeading from './SectionHeading'

const roles = [
  {
    name: 'Students',
    tone: 'bg-rotation-1',
    top: 'top-24',
    line: 'Know what is next, and see how far you have come.',
    can: ['Pick up a lesson where you left it', 'Take quizzes and see results instantly', 'Join live classes from the timetable', 'Ask teachers questions in chat', 'Track progress lesson by lesson', 'Receive certificates on completion'],
  },
  {
    name: 'Teachers',
    tone: 'bg-rotation-2',
    top: 'top-28',
    line: 'Build the course once, then spend your time teaching.',
    can: ['Assemble modules, lessons and materials', 'Set quizzes that mark themselves', 'Grade assignments with feedback', 'Teach live with whiteboard and chat', 'See who attended and who is behind', 'Post announcements to a class'],
  },
  {
    name: 'Administrators',
    tone: 'bg-rotation-3',
    top: 'top-32',
    line: 'Oversee every campus without chasing spreadsheets.',
    can: ['Approve courses before they go live', 'Verify teachers before they teach', 'Give heads access to their own branch', 'Watch enrolment and activity trends', 'Review a permanent audit log', 'Block or restore accounts'],
  },
]

const panel = 'rounded-2xl bg-bg p-5 text-ink'

function Vignette({ name }) {
  if (name === 'Students')
    return (
      <div className={panel}>
        <p className="text-sm text-ink/60">Unit 3 quiz, submitted</p>
        <p className="mt-2 font-display text-7xl font-normal">8<span className="text-ink/30">/10</span></p>
        <div className="mt-5 flex gap-1.5" aria-label="8 of 10 answers correct" role="img">
          {[1, 1, 1, 0, 1, 1, 1, 1, 0, 1].map((ok, i) => <span key={i} className={`h-8 flex-1 rounded-md ${ok ? 'bg-primary' : 'bg-primary/15'}`} />)}
        </div>
        <p className="mt-4 text-sm">Review the two you missed before Friday.</p>
      </div>
    )
  if (name === 'Teachers')
    return (
      <div className={panel}>
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-primary text-bg"><Video size={18} aria-hidden /></span>
          <span>
            <span className="block font-semibold">Doubt session, XI-B</span>
            <span className="block text-sm text-ink/60">Today, 4:00 PM</span>
          </span>
        </div>
        <ul className="mt-4 text-sm">
          {[['Attended', '34'], ['Joined late', '2'], ['Absent', '2']].map(([k, v]) => (
            <li key={k} className="flex justify-between border-t border-primary/10 py-3"><span>{k}</span><span className="font-semibold">{v}</span></li>
          ))}
        </ul>
      </div>
    )
  return (
    <div className={panel}>
      <p className="text-sm text-ink/60">Waiting for your approval</p>
      <ul className="mt-2">
        {[['Statistics XII', 'Course'], ['S. Nair', 'Teacher identity'], ['Organic Chemistry', 'Course']].map(([title, kind]) => (
          <li key={title} className="flex items-center justify-between border-t border-primary/10 py-3.5 first:border-0">
            <span><span className="block font-semibold">{title}</span><span className="block text-sm text-ink/60">{kind}</span></span>
            <BadgeCheck className="text-primary" size={22} aria-hidden />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Roles() {
  return (
    <section id="platform" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 lg:py-28">
      <SectionHeading title="Three points of view, one shared record.">
        A quiz a teacher publishes is the same quiz a student takes and an administrator reports on. Nobody re-enters anything.
      </SectionHeading>

      {/* Panels stack over one another on tall desktop screens */}
      <div className="mt-14 space-y-5">
        {roles.map((role) => (
          <article key={role.name} className={`grid gap-8 rounded-[20px] p-6 text-night sm:p-10 lg:min-h-[440px] lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-14 ${role.tone} ${role.top} lg:[@media(min-height:700px)]:sticky`}>
            <div>
              <h3 className="font-display text-4xl font-normal sm:text-5xl">{role.name}</h3>
              <p className="mt-3 max-w-md text-lg font-medium">{role.line}</p>
              <ul className="mt-8 grid gap-x-8 sm:grid-cols-2">
                {role.can.map((item) => (
                  <li key={item} className="flex gap-2.5 border-t border-night/20 py-3 text-sm leading-snug">
                    <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <Vignette name={role.name} />
          </article>
        ))}
      </div>
    </section>
  )
}
