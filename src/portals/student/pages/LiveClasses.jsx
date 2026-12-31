/* Live classes: the next one on a stage with a countdown and a ready room, the week ahead,
   and recordings to watch again. */
import { BellPlus, BellRing, Mic, MicOff, Play, Radio, Video, VideoOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Initials } from '../components/deco'
import { Button, Drawer, ring, tones } from '../components/ui'
import { Tabs } from '../../../components/portal/ui'
import { niceDate, today } from '../../teacher/lib/grades'
import { shift } from '../../teacher/components/sessionForm'
import { useMyLiveClasses } from '../components/myLiveClasses'
import { educatorOf } from '../services/learning'
import { courses, recordings, student } from '../data'

const course = (id) => courses.find((c) => c.id === id)
const card = 'rounded-2xl border border-night/8 bg-white'
/* each subject keeps the colour its class card has */
const TONE = { 'Data Structures': 'mint', 'Database Systems': 'sky', 'Operating Systems': 'butter', 'Computer Networks': 'lilac' }
const ACCENT = { mint: 'bg-mint', sky: 'bg-rotation-3', butter: 'bg-rotation-1', lilac: 'bg-rotation-4' }
const title = 'font-display text-lg font-semibold tracking-tight'
const part = (d, options) => new Date(`${d}T12:00`).toLocaleDateString('en-GB', options)
const when = (x) => (x.date === today() ? 'Today' : niceDate(x.date))

/* time left, refreshed often enough to read in minutes */
function Countdown({ to }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t) }, [])
  const mins = Math.max(0, Math.ceil((new Date(to) - now) / 60000))
  const boxes = [['days', Math.floor(mins / 1440)], ['hours', Math.floor(mins / 60) % 24], ['minutes', mins % 60]]
  return (
    <dl aria-label="Starts in" className="flex gap-2">
      {boxes.map(([k, v]) => <div key={k} className="flex w-18 flex-col-reverse items-center rounded-lg border border-night/10 py-2"><dt className="text-[10px] font-semibold text-night/45 uppercase">{k}</dt><dd className="font-display text-2xl leading-tight font-bold tabular-nums">{String(v).padStart(2, '0')}</dd></div>)}
    </dl>
  )
}

function Toggle({ on, onClick, label, icons: [On, Off] }) {
  const Icon = on ? On : Off
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`inline-flex h-10 items-center gap-2 rounded-lg border border-night/15 bg-white px-3.5 text-sm transition-colors duration-200 aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>
      <Icon size={16} aria-hidden /> {label} {on ? 'on' : 'off'}
    </button>
  )
}

export default function LiveClasses() {
  const coming = useMyLiveClasses()
  const [now] = coming
  const [waiting, setWaiting] = useState(false)
  const [mic, setMic] = useState(false)
  const [camera, setCamera] = useState(false)
  const [reminders, setReminders] = useState([])
  const [subject, setSubject] = useState('all')
  const [open, setOpen] = useState(null) // the recording being opened
  const live = now?.state === 'Live now'
  const teacher = now && educatorOf(now.cls)
  const week = Array.from({ length: 7 }, (_, i) => shift(today(), i))
  const shown = recordings.filter((r) => subject === 'all' || r.course === subject)
  const missed = recordings.filter((r) => r.missed)
  const remind = (id) => setReminders(reminders.includes(id) ? reminders.filter((x) => x !== id) : [...reminders, id])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h2 className="font-display text-3xl font-bold tracking-tight">Live classes</h2>
        <p className="mt-1 text-sm text-night/55">Join on time, see your week and catch up on recordings.</p>
      </header>
      {!now ? <p className={`${card} px-5 py-10 text-center text-sm text-night/60`}>No live classes are scheduled. They appear here when your faculty schedules one.</p> : (
        <section aria-label="Next live class" className={`${card} relative grid overflow-hidden shadow-sm shadow-night/5 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-night/8 px-5 py-3.5 sm:px-7 lg:col-span-2">
            <div className="flex items-center gap-3">
              <span aria-hidden className={`grid size-9 place-items-center rounded-lg ${live ? 'bg-rotation-2 text-night' : 'bg-night text-mint'}`}><Radio size={16} className={live ? 'animate-pulse motion-reduce:animate-none' : ''} /></span>
              <p className="leading-tight"><span className="block text-sm font-bold">{live ? 'Live now' : 'Next live class'}</span><span className="block text-xs text-night/55">{when(now)} at {now.start}</span></p>
            </div>
            <p className={`rounded-md px-2.5 py-1 text-xs font-semibold ${tones[TONE[now.cls.subject] ?? 'mint']}`}>{now.cls.subject}</p>
          </div>
          <div className="flex flex-wrap content-center items-center justify-between gap-x-6 gap-y-5 px-5 py-5 sm:px-7">
            <div className="min-w-0 space-y-5">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-tight">{now.title || now.type}</h3>
              <p className="mt-1 text-sm text-night/55">{when(now)}, {now.start} to {now.end}</p>
            </div>
            <div className="flex items-center gap-3"><Initials name={teacher.name} className="size-10 text-sm" /><p className="text-sm"><span className="block font-semibold">{teacher.name}</span><span className="block text-xs text-night/50">{now.type}, {now.delivery.toLowerCase()}</span></p></div>
            </div>
            {!live && <div><p className="mb-1.5 text-xs font-medium text-night/50">Starts in</p><Countdown to={`${now.date}T${now.start}`} /></div>}
            {now.notes && <div className="w-full rounded-xl bg-night/5 px-4 py-3"><h4 className="text-sm font-semibold">What this class covers</h4><p className="mt-1 text-sm whitespace-pre-line text-night/65">{now.notes}</p></div>}
          </div>

          {/* the ready room: what you will look like on the call, before the meeting opens */}
          <div className="flex flex-col justify-center gap-3 border-night/8 bg-night/3 p-4 max-lg:border-t lg:border-l">
            <div className={`relative grid aspect-video place-items-center overflow-hidden rounded-xl text-ink ${camera && waiting ? 'bg-night ring-2 ring-mint' : 'bg-night'}`}>
              <span className="grid size-12 place-items-center rounded-full bg-white/10 font-display text-sm font-bold">{student.initials}</span>
              <p className="absolute top-2.5 left-3 text-[11px] font-medium text-ink/55">Preview</p>
              <p className="absolute bottom-2 left-2 rounded-md bg-white/10 px-2 py-1 text-[11px]">{waiting ? `Camera ${camera ? 'on' : 'off'}, mic ${mic ? 'on' : 'off'}` : student.name}</p>
            </div>
            {waiting && now.link ? (
              <>
                <p role="status" className="text-center text-sm text-night/70">Set your mic and camera, then open the meeting.</p>
                <div className="flex justify-center gap-2">
                  <Toggle on={mic} onClick={() => setMic(!mic)} label="Mic" icons={[Mic, MicOff]} />
                  <Toggle on={camera} onClick={() => setCamera(!camera)} label="Camera" icons={[Video, VideoOff]} />
                </div>
                <a href={now.link} target="_blank" rel="noreferrer" className={`rounded-lg bg-night px-4 py-3 text-center text-sm font-semibold text-ink ${ring}`}>Open meeting</a>
                <button type="button" onClick={() => setWaiting(false)} className={`h-8 text-sm text-night/60 underline-offset-4 hover:underline ${ring}`}>Leave</button>
              </>
            ) : (
              <>
                <Button className="w-full !rounded-lg" disabled={!now.link} onClick={() => setWaiting(true)}><Video size={17} aria-hidden /> Join class</Button>
                <p className="text-center text-xs text-night/55">{now.link ? 'You can set your mic and camera before going in.' : 'The meeting link has not been added yet.'}</p>
              </>
            )}
          </div>
        </section>
      )}

      {now && (
        <section aria-label="Coming up">
          <h2 className={`mb-3 ${title}`}>Your week</h2>
          <div className={`${card} overflow-hidden`}>
            <ol aria-label="Next seven days" className="grid grid-cols-7 border-b border-night/8 bg-night/2 py-2">
              {week.map((d) => {
                const count = coming.filter((x) => x.date === d).length
                return (
                  <li key={d} className="flex flex-col items-center gap-1">
                    <span className={`text-[10px] font-semibold uppercase ${d === today() ? 'text-night' : 'text-night/40'}`}>{d === today() ? 'Today' : part(d, { weekday: 'short' })}</span>
                    <span className={`grid size-8 place-items-center rounded-full text-sm tabular-nums ${d === today() ? 'bg-night font-bold text-ink' : count ? 'bg-white font-bold ring-1 ring-night/15' : 'text-night/45'}`}>{Number(d.slice(8))}</span>
                    <span aria-hidden className={`h-1 w-3 rounded-full ${count ? 'bg-mint-deep' : ''}`} />
                    <span className="sr-only">{count} live classes</span>
                  </li>
                )
              })}
            </ol>
            <ul className="divide-y divide-night/8">
              {coming.slice(0, 6).map((x) => {
                const set = reminders.includes(x.id)
                return (
                  <li key={x.cls.id + x.id} className="flex flex-wrap items-center gap-4 px-4 py-3 sm:px-5">
                    <p className="w-24 shrink-0 leading-tight"><span className="block font-display font-bold tabular-nums">{x.start}</span><span className="text-xs text-night/55">{when(x)}</span></p>
                    <span aria-hidden className={`h-10 w-1 rounded-full ${ACCENT[TONE[x.cls.subject] ?? 'mint']}`} />
                    <div className="min-w-0 flex-1 basis-40"><h3 className="text-sm font-semibold">{x.title || x.type}</h3><p className="text-xs text-night/55">{x.cls.subject}, until {x.end}</p></div>
                    {x.state === 'Live now' ? <span className="rounded-md bg-rotation-2/25 px-2 py-1 text-xs font-semibold">Live now</span> : (
                      <Button variant={set ? 'dark' : 'light'} className="h-9 !rounded-lg" aria-pressed={set} onClick={() => remind(x.id)}>
                        {set ? <><BellRing size={15} aria-hidden /> Reminder set</> : <><BellPlus size={15} aria-hidden /> Remind me</>}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      <section aria-label="Recordings">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className={title}>Watch again</h2>
          <Tabs label="Subject" value={subject} onChange={setSubject} options={[['all', 'All'], ...recordings.map((r) => [r.course, course(r.course).name])]} />
        </div>
        {subject === 'all' && missed.map((r) => (
          <button key={r.title} type="button" onClick={() => setOpen(r)} className={`${card} group mb-4 flex w-full items-center gap-4 p-3.5 text-left transition-[border-color,box-shadow] duration-300 ease-out hover:border-night/25 hover:shadow-lg hover:shadow-night/8 ${ring}`}>
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-night text-mint transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"><Play size={15} fill="currentColor" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Catch up: {r.title}</span><span className="block text-xs text-night/55">{course(r.course).name}, {r.date}, {r.mins} minutes</span></span>
            <span className="rounded-full bg-rotation-2/20 px-2.5 py-1 text-xs font-semibold max-sm:hidden">You missed this</span>
          </button>
        ))}
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((r) => {
            const c = course(r.course)
            const tone = TONE[c.name] ?? 'sky'
            return (
              <li key={r.title}>
                <button type="button" onClick={() => setOpen(r)} className={`group block w-full rounded-xl text-left ${ring}`}>
                  {/* a still from the recording: the opening slide, so it reads as a video and not a course */}
                  <span className={`relative block aspect-video overflow-hidden rounded-xl p-3 ${tones[tone]}`}>
                    <span aria-hidden className="relative flex h-full flex-col justify-center overflow-hidden rounded-lg bg-white pr-3 pl-5 shadow-sm shadow-night/8">
                      <span className={`absolute inset-y-0 left-0 w-1 ${ACCENT[tone]}`} />
                      <span className="text-[10px] font-semibold text-night/45 uppercase">{c.name}</span>
                      <span className="mt-1 mb-3 line-clamp-2 font-display text-sm leading-snug font-bold">{r.title}</span>
                    </span>
                    <span aria-hidden className="absolute bottom-2 left-2 grid size-8 place-items-center rounded-full bg-night text-ink transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"><Play size={12} fill="currentColor" /></span>
                    <span className="absolute right-2 bottom-2 rounded-md bg-night px-1.5 py-0.5 text-[11px] font-semibold text-ink tabular-nums">{r.mins} min</span>
                    {r.missed && <span className="absolute top-2 right-2 rounded-md bg-rotation-2 px-2 py-0.5 text-[11px] font-semibold">Missed</span>}
                  </span>
                  <span className="mt-3 flex items-start gap-3">
                    <Initials name={c.teacher} className="size-9 text-xs" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{r.title}</span>
                      <span className="block truncate text-xs text-night/55">{c.name}</span>
                      <span className="block truncate text-xs text-night/45">{c.teacher} · {r.date}</span>
                    </span>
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
