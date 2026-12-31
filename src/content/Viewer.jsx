/* What a student sees for each kind of content. The faculty preview uses the same component.
   value: this student's record. onSave(patch): keep it. files.read(id): the stored file. */
import { Check, CircleCheck, Download, ExternalLink, Pause, Play, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/portal/ui'
import Activity from './Activities'
import { draw, printNotes, prose } from './rich'

export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const input = 'w-full rounded-2xl border border-night/12 bg-white px-4 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-night'

function useFile(id, read) {
  const [file, setFile] = useState({ url: '', missing: false, blob: null })
  useEffect(() => {
    if (!id) return
    let url = ''
    let live = true
    Promise.resolve(read(id)).catch(() => null).then((blob) => {
      if (!live) return
      if (blob) url = URL.createObjectURL(blob)
      setFile({ url, blob, missing: !blob })
    })
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [id, read])
  return file
}

function DoneRow({ done, label, onDone }) {
  return done
    ? <p className="flex items-center gap-2 text-sm font-medium text-night/60"><CircleCheck size={17} className="text-mint-deep" aria-hidden /> Completed</p>
    : <Button onClick={onDone}><Check size={15} aria-hidden /> {label}</Button>
}

function FileLink({ item, file, onUse }) {
  if (!item.fileId) return null
  if (file.missing) return <p className="text-sm text-night/55">{item.name} is not stored in this browser.</p>
  return (
    <a href={file.url || undefined} download={item.name} onClick={onUse} className="inline-flex h-10 items-center gap-2 rounded-full border border-night/12 bg-white px-5 text-sm font-medium hover:border-night/35">
      <Download size={15} aria-hidden /> {item.name}
    </a>
  )
}

function Note({ item, value, onSave, files }) {
  const file = useFile(item.fileId, files.read)
  return (
    <div className="space-y-4">
      {item.html && <article className={`rounded-3xl border border-night/8 bg-white px-5 py-3 sm:px-8 sm:py-5 ${prose}`} dangerouslySetInnerHTML={{ __html: draw(item.html) }} />}
      <div className="flex flex-wrap items-center gap-2">
        {item.html && <Button variant="light" onClick={() => printNotes(item.title, item.html)}><Download size={15} aria-hidden /> Download PDF</Button>}
        <FileLink item={item} file={file} />
        <DoneRow done={value?.done} label="Mark as read" onDone={() => onSave({ done: true })} />
      </div>
    </div>
  )
}

const youtube = (url) => url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/)?.[1]

function Video({ item, value, onSave, files }) {
  const file = useFile(item.fileId, files.read)
  const player = useRef(null)
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [jump, setJump] = useState(null)
  const yt = item.url && youtube(item.url)
  const src = item.fileId ? file.url : /\.(mp4|webm|mov)(\?|$)/i.test(item.url) ? item.url : ''
  const demo = item.sample && !item.url && !item.fileId
  const length = item.length || 600

  /* the sample lecture has no file, so its timeline is stepped along here */
  useEffect(() => {
    if (!demo || !playing) return
    const t = setInterval(() => setAt((s) => Math.min(length, s + 5)), 1000)
    return () => clearInterval(t)
  }, [demo, playing, length])

  const seek = (seconds) => { setAt(seconds); setJump(seconds); if (player.current) { player.current.currentTime = seconds; player.current.play()?.catch(() => {}) } }
  const current = [...item.chapters].reverse().find((c) => c.at <= at)
  return (
    <div className="space-y-4">
      <div className="aspect-video overflow-hidden rounded-2xl bg-night text-ink shadow-lg shadow-night/10">
        {yt ? <iframe title={item.title} className="size-full" allow="fullscreen; encrypted-media" src={`https://www.youtube-nocookie.com/embed/${yt}${jump == null ? '' : `?start=${jump}&autoplay=1`}`} />
          : src ? <video ref={player} src={src} controls className="size-full" onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onEnded={() => onSave({ done: true })} />
            : demo ? (
              <div className="flex size-full flex-col">
                <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'} className="group relative m-2 mb-0 flex min-h-0 flex-1 flex-col items-start justify-center overflow-hidden rounded-xl bg-white px-6 text-left text-night focus-visible:outline-2 focus-visible:outline-mint sm:px-12">
                  <span className="h-1 w-10 rounded-full bg-mint-deep" />
                  <span className="mt-3 line-clamp-2 max-w-md font-display text-xl font-bold tracking-tight sm:text-3xl">{current?.title ?? item.title}</span>
                  <span className="mt-1 text-sm text-night/55">{item.title}</span>
                  <span className="absolute top-3 right-4 text-[11px] text-night/40">Sample lecture, simulated at 5× speed</span>
                  <span aria-hidden className={`absolute right-5 bottom-5 grid size-14 place-items-center rounded-full bg-night text-ink transition-[scale,opacity] duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none ${playing && at < length ? 'opacity-0 group-hover:opacity-100' : ''}`}>{playing && at < length ? <Pause size={20} /> : <Play size={20} fill="currentColor" />}</span>
                </button>
                <div className="flex items-center gap-3 px-4 py-2.5">
                  <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-mint">{playing && at < length ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}</button>
                  <input type="range" min={0} max={length} value={at} onChange={(e) => setAt(+e.target.value)} aria-label="Position" className="h-1 min-w-0 flex-1 cursor-pointer accent-mint" />
                  <p className="shrink-0 text-xs text-ink/70 tabular-nums">{clock(at)} / {clock(length)}</p>
                </div>
              </div>
            ) : item.url ? <p className="grid size-full place-items-center p-6 text-center text-sm"><a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 underline">Open the video <ExternalLink size={15} aria-hidden /></a></p>
              : <p className="grid size-full place-items-center p-6 text-sm text-ink/60">{file.missing ? 'This recording is not stored in this browser.' : 'No recording yet.'}</p>}
      </div>
      {item.description && <p className="text-sm whitespace-pre-wrap text-night/70">{item.description}</p>}
      {item.chapters.length > 0 && (
        <div>
          <h4 className="mb-1 text-sm font-semibold">Chapters</h4>
          <ul className="divide-y divide-night/8">
            {item.chapters.map((c, i) => <li key={i}><button type="button" onClick={() => seek(c.at)} aria-current={current === c || undefined} className="flex w-full items-center gap-4 py-2 text-left text-sm hover:bg-night/4 aria-[current=true]:font-semibold"><span className="w-12 text-night/50 tabular-nums">{clock(c.at)}</span>{c.title}</button></li>)}
          </ul>
        </div>
      )}
      {item.transcript && <details className="rounded-2xl border border-night/10 bg-white px-4 py-3"><summary className="cursor-pointer text-sm font-semibold">Transcript</summary><p className="mt-2 text-sm leading-7 whitespace-pre-wrap text-night/70">{item.transcript}</p></details>}
      <DoneRow done={value?.done} label="Mark as watched" onDone={() => onSave({ done: true })} />
    </div>
  )
}

function Resource({ item, value, onSave, files }) {
  const file = useFile(item.fileId, files.read)
  const used = () => onSave({ done: true })
  const pdf = file.blob && /\.pdf$/i.test(item.name)
  const image = file.blob && /\.(png|jpe?g|gif|webp)$/i.test(item.name)
  return (
    <div className="space-y-4">
      {item.about && <p className="text-sm whitespace-pre-wrap text-night/70">{item.about}</p>}
      {pdf && <iframe title={item.name} src={file.url} className="h-[28rem] w-full rounded-2xl border border-night/10" />}
      {image && <img src={file.url} alt={item.title} className="max-h-96 rounded-2xl" />}
      <div className="flex flex-wrap items-center gap-2">
        {item.kind === 'link' && <a href={item.url} target="_blank" rel="noreferrer" onClick={used} className="inline-flex h-10 items-center gap-2 rounded-full bg-night px-5 text-sm font-medium text-ink">Open link <ExternalLink size={15} aria-hidden /></a>}
        <FileLink item={item} file={file} onUse={used} />
        <DoneRow done={value?.done} label="Mark as done" onDone={used} />
      </div>
    </div>
  )
}

function Discussion({ item, value, onSave, peers = [] }) {
  const [text, setText] = useState('')
  const mine = value?.response
  const label = item.kind === 'reflection' ? 'Your reflection' : item.kind === 'question' ? 'Your question' : 'Your reply'
  return (
    <div className="space-y-4">
      <p className="rounded-3xl border border-night/8 bg-white p-5 text-[15px] leading-7 whitespace-pre-wrap">{item.prompt}</p>
      {item.kind === 'reflection' && <p className="text-xs text-night/50">Only your teacher can read this.</p>}
      {mine ? (
        <div className="rounded-2xl bg-night/5 px-4 py-3 text-sm"><p className="mb-1 text-xs font-semibold text-night/50">{label}</p><p className="whitespace-pre-wrap">{mine}</p>
          <button type="button" className="mt-2 text-xs font-medium underline underline-offset-4" onClick={() => { setText(mine); onSave({ response: '' }) }}>Edit</button></div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) onSave({ response: text.trim(), done: true }) }} className="space-y-2">
          <textarea aria-label={label} placeholder={label} rows={4} value={text} onChange={(e) => setText(e.target.value)} className={input} />
          <Button type="submit" disabled={!text.trim()}>Post</Button>
        </form>
      )}
      {item.kind !== 'reflection' && peers.length > 0 && (
        <div>
          <h4 className="mb-1 text-sm font-semibold">From the class</h4>
          <ul className="divide-y divide-night/8">{peers.map((p) => <li key={p.name} className="py-3 text-sm"><span className="font-semibold">{p.name}</span><p className="whitespace-pre-wrap text-night/70">{p.text}</p></li>)}</ul>
        </div>
      )}
    </div>
  )
}

const views = { note: Note, video: Video, resource: Resource, activity: Activity, discussion: Discussion }

export default function Viewer(props) {
  const View = views[props.item.type]
  return View ? <View {...props} /> : null
}

/* preview for the teacher: behaves like the student's screen and keeps nothing */
export function Preview({ item, files }) {
  const [value, setValue] = useState({})
  return <Viewer item={item} value={value} files={files} onSave={(patch) => setValue((v) => ({ ...v, ...patch }))} />
}
