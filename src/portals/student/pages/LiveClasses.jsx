import { Check, Mic, MicOff, Play, Video, VideoOff } from 'lucide-react'
import { useState } from 'react'
import CourseCover, { colours } from '../components/CourseCover'
import { Button, Drawer, ring } from '../components/ui'
import { niceDate, today } from '../../teacher/lib/grades'
import { useMyLiveClasses } from '../components/myLiveClasses'
import { courses, recordings } from '../data'

const course = (id) => courses.find((c) => c.id === id)
const cover = (art) => ({ background: `linear-gradient(205deg, ${colours[art][0]}, ${colours[art][1]} 85%)` })
const card = 'rounded-3xl border border-night/8 bg-white'

function Toggle({ on, onClick, label, icons: [On, Off] }) {
  const Icon = on ? On : Off
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`inline-flex h-10 items-center gap-2 rounded-full border border-white/20 px-4 text-sm aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-night ${ring} focus-visible:outline-mint`}>
      <Icon size={16} aria-hidden /> {label} {on ? 'on' : 'off'}
    </button>
  )
}

export default function LiveClasses() {
  const coming = useMyLiveClasses()
  const [now, ...later] = coming
  const [waiting, setWaiting] = useState(false)
  const [mic, setMic] = useState(false)
  const [camera, setCamera] = useState(false)
  const [reminders, setReminders] = useState([])
  const [open, setOpen] = useState(null) // the recording being opened
  const when = (x) => (x.date === today() ? 'Today' : niceDate(x.date))

  return (
    <div className="space-y-3">
      {!now ? <p className={`${card} p-4 text-sm text-night/60`}>No live classes are scheduled. They appear here when your faculty schedules one.</p> : (
        <section aria-label="Next live class" className="relative isolate grid gap-4 overflow-hidden rounded-3xl bg-night px-5 py-4 text-ink lg:grid-cols-12">
          <div aria-hidden className="absolute -top-40 -left-24 -z-10 size-96 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.28),transparent)]" />
          <div className="flex flex-col items-start lg:col-span-7">
            <p className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-night">{now.state === 'Live now' ? 'Live now' : `${when(now)} at ${now.start}`}</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">{now.title || now.type}</h2>
            <p className="text-xs text-ink/65">{now.cls.subject}, {when(now)}, {now.start} to {now.end}</p>
            {waiting && now.link ? (
              <>
                <p role="status" className="mt-3 text-sm">Set your mic and camera, then open the meeting.</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Toggle on={mic} onClick={() => setMic(!mic)} label="Mic" icons={[Mic, MicOff]} />
                  <Toggle on={camera} onClick={() => setCamera(!camera)} label="Camera" icons={[Video, VideoOff]} />
                  <a href={now.link} target="_blank" rel="noreferrer" className={`rounded-full bg-mint px-4 py-2 text-sm font-semibold text-night ${ring}`}>Open meeting</a>
                  <button type="button" onClick={() => setWaiting(false)} className={`h-10 rounded-full px-4 text-sm text-ink/70 underline-offset-4 hover:underline ${ring} focus-visible:outline-mint`}>Leave</button>
                </div>
              </>
            ) : (
              <Button variant="mint" className="mt-3" disabled={!now.link} onClick={() => setWaiting(true)}><Video size={17} aria-hidden /> Join class</Button>
            )}
          </div>
          {now.notes && (
            <div className="rounded-2xl bg-white/8 px-4 py-3 lg:col-span-5">
              <h3 className="text-sm font-semibold">What this class covers</h3>
              <p className="mt-2 text-xs whitespace-pre-line text-ink/75">{now.notes}</p>
            </div>
          )}
        </section>
      )}

      {later.length > 0 && (
        <section aria-label="Coming up">
          <h2 className="font-display text-base font-bold tracking-tight">Coming up</h2>
          <ul className="mt-2 grid gap-3 md:grid-cols-3">
            {later.slice(0, 6).map((x) => {
              const set = reminders.includes(x.id)
              return (
                <li key={x.cls.id + x.id} className={`${card} flex flex-col p-3.5`}>
                  <p className="leading-tight"><span className="block font-display text-sm font-bold">{when(x)}, {x.start}</span><span className="text-xs text-night/55">until {x.end}</span></p>
                  <h3 className="mt-2.5 text-sm font-semibold">{x.title || x.type}</h3>
                  <p className="mb-2.5 text-xs text-night/55">{x.cls.subject}</p>
                  <Button variant={set ? 'dark' : 'light'} className="mt-auto h-9 w-full" aria-pressed={set} onClick={() => setReminders(set ? reminders.filter((id) => id !== x.id) : [...reminders, x.id])}>
                    {set ? <><Check size={15} aria-hidden /> Reminder set</> : 'Remind me'}
                  </Button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section aria-label="Recordings">
        <h2 className="font-display text-base font-bold tracking-tight">Watch again</h2>
        <ul className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {recordings.map((r) => {
            const c = course(r.course)
            return (
              <li key={r.title} className="flex">
                <button type="button" onClick={() => setOpen(r)} className={`${card} group flex w-full flex-col overflow-hidden text-left transition-colors hover:border-night/30 ${ring}`}>
                  <span className="relative grid h-24 w-full place-items-center text-white" style={cover(c.art)}>
                    <span className="grid size-11 place-items-center rounded-full bg-white/90 text-night transition-transform group-hover:scale-110"><Play size={18} fill="currentColor" aria-hidden /></span>
                    <span className="absolute right-2.5 bottom-2.5 rounded-full bg-night/70 px-2 py-0.5 text-[11px] tabular-nums">{r.mins} min</span>
                    {r.missed && <span className="absolute top-2.5 left-2.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-night">You missed this</span>}
                  </span>
                  <span className="block px-3.5 py-2">
                    <span className="block truncate text-sm font-semibold">{r.title}</span>
                    <span className="block truncate text-xs text-night/55">{c.name}, {r.date}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      {open && (
        <Drawer title={open.title} onClose={() => setOpen(null)}>
          <p className="text-sm text-night/60">{course(open.course).name}, recorded {open.date}, {open.mins} minutes</p>
          <p className="mt-4 rounded-2xl bg-night/5 p-4 text-sm">The recording isn’t connected in this demo.</p>
        </Drawer>
      )}
    </div>
  )
}
