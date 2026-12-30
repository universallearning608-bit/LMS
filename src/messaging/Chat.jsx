/* The inbox list and the chat window, used by both portals. */
import { ArrowLeft, Check, CheckCheck, Paperclip, Search, SendHorizontal, Smile, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { FileList } from '../assignments/Files'
import { MATERIAL_ACCEPT, sizeText } from '../assignments/model'
import { ring } from '../components/portal/ui'
import { saveFile } from '../portals/teacher/services/teacherApi'
import { clock, dayLabel, initials, listTime, preview, today7 } from './model'

const EMOJI = ['😀', '😊', '😂', '🙂', '😍', '🤔', '😅', '😢', '👍', '👎', '👏', '🙏', '🎉', '✅', '❌', '❓', '📚', '📝', '⏰', '💡', '🔥', '⭐', '❤️', '💯']
const round = `grid size-10 shrink-0 place-items-center rounded-full hover:bg-night/6 ${ring}`

export function Avatar({ name, online, className = 'size-11 text-sm' }) {
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-full bg-night font-display font-bold text-mint ${className}`}>
      <span aria-hidden>{initials(name)}</span>
      {online != null && <span className={`absolute right-0 bottom-0 size-3 rounded-full ring-2 ring-white ${online ? 'bg-mint-deep' : 'bg-night/25'}`}><span className="sr-only">{online ? 'Online' : 'Offline'}</span></span>}
    </span>
  )
}

export function Inbox({ items, selected, onSelect, searchLabel, className }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const unread = items.filter((i) => i.unread).length
  const q = query.trim().toLowerCase()
  const shown = items.filter((i) => `${i.name} ${i.search}`.toLowerCase().includes(q) && (filter === 'All' || (filter === 'Unread' ? i.unread : i.last && i.last.at.slice(0, 10) >= today7())))
    .sort((a, b) => (b.last?.at ?? '').localeCompare(a.last?.at ?? '') || a.name.localeCompare(b.name))
  return (
    <section aria-label="Conversations" className={`min-h-0 flex-col border-night/8 lg:flex lg:border-r ${className}`}>
      <div className="space-y-2 p-3">
        <label className="flex h-10 items-center gap-2 rounded-full bg-night/5 px-4 focus-within:outline-2 focus-within:outline-mint-deep">
          <Search size={15} aria-hidden className="text-night/45" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={searchLabel} placeholder={searchLabel} className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm" />
        </label>
        <div role="group" aria-label="Filter" className="flex gap-1">
          {['All', 'Unread', 'Recent'].map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)} className={`h-8 rounded-full px-3 text-xs font-semibold ${filter === name ? 'bg-night text-ink' : 'text-night/55 hover:text-night'} ${ring}`}>{name}{name === 'Unread' && unread ? ` (${unread})` : ''}</button>
          ))}
        </div>
      </div>
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {shown.map((i) => (
          <li key={i.key}>
            <button type="button" aria-current={i.key === selected || undefined} onClick={() => onSelect(i.key)} className={`flex w-full gap-3 rounded-2xl p-2.5 text-left hover:bg-night/4 aria-[current]:bg-mint/30 ${ring}`}>
              <Avatar name={i.name} online={i.online} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2"><span className="truncate text-sm font-semibold">{i.name}</span><span className="shrink-0 text-[11px] text-night/45">{listTime(i.last?.at)}</span></span>
                <span className="flex items-center justify-between gap-2">
                  <span className={`truncate text-xs ${i.unread ? 'font-semibold text-night' : 'text-night/55'}`}>{i.last ? `${i.last.mine ? 'You: ' : ''}${preview(i.last)}` : i.hint}</span>
                  {i.unread > 0 && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-night text-[11px] font-bold text-mint">{i.unread}<span className="sr-only"> unread</span></span>}
                </span>
              </span>
            </button>
          </li>
        ))}
        {!shown.length && <li className="p-6 text-center text-sm text-night/55">{filter === 'Unread' && !q ? 'Nothing unread.' : 'No conversations here.'}</li>}
      </ul>
    </section>
  )
}

function Marked({ text, q }) {
  if (!q) return text
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
  return parts.map((part, i) => (i % 2 ? <mark key={i} className="rounded bg-warning text-night">{part}</mark> : part))
}

/* mount with key={conversation}, so the draft and the "new messages" line belong to one chat */
export default function Chat({ name, subtitle, online, messages, onSend, onBack, actions, panel, draft, onDraft }) {
  const [files, setFiles] = useState([])
  const [emoji, setEmoji] = useState(false)
  const [finding, setFinding] = useState(false)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [firstNew] = useState(() => messages.find((m) => m.unread)?.key)
  const log = useRef(null)
  const input = useRef(null)
  const q = finding ? query.trim() : ''
  const shown = q ? messages.filter((m) => `${m.text} ${(m.files ?? []).map((f) => f.name).join(' ')}`.toLowerCase().includes(q.toLowerCase())) : messages

  useEffect(() => { log.current.scrollTop = log.current.scrollHeight }, [messages.length, q])

  const attach = async (list) => {
    setError('')
    for (const f of list) {
      if (!MATERIAL_ACCEPT.split(',').includes(`.${f.name.split('.').pop().toLowerCase()}`)) { setError(`${f.name}: this kind of file cannot be sent.`); continue }
      if (f.size > 25 * 1048576) { setError(`${f.name}: the limit is 25 MB.`); continue }
      try { const saved = await saveFile(f); setFiles((x) => [...x, saved]) } catch { setError('This browser could not store the file.') }
    }
  }
  const send = (e) => {
    e?.preventDefault()
    if (!draft.trim() && !files.length) return
    onSend(draft.trim(), files)
    onDraft('')
    setFiles([])
    setEmoji(false)
  }
  const add = (symbol) => { onDraft(draft + symbol); input.current.focus() }

  return (
    <>
      <header className="flex items-center gap-3 border-b border-night/8 px-3 py-2.5 sm:px-4">
        <button type="button" onClick={onBack} aria-label="Back to conversations" className={`${round} lg:hidden`}><ArrowLeft size={17} aria-hidden /></button>
        <Avatar name={name} online={online.online} className="size-10 text-sm" />
        <div className="mr-auto min-w-0">
          <h2 className="truncate font-display text-base font-bold tracking-tight">{name}</h2>
          <p className="truncate text-xs text-night/55">{subtitle} · {online.text}</p>
        </div>
        <button type="button" onClick={() => { setFinding(!finding); setQuery('') }} aria-pressed={finding} aria-label="Search messages" title="Search messages" className={`${round} aria-pressed:bg-night aria-pressed:text-ink`}><Search size={17} aria-hidden /></button>
        {actions}
      </header>
      {finding && (
        <div className="flex items-center gap-3 border-b border-night/8 px-4 py-2">
          <input autoFocus type="search" aria-label="Search in this chat" placeholder="Search in this chat" value={query} onChange={(e) => setQuery(e.target.value)} className="h-9 min-w-0 flex-1 rounded-full bg-night/5 px-4 text-sm outline-none focus:bg-night/8" />
          {q && <p className="shrink-0 text-xs text-night/55">{shown.length} found</p>}
        </div>
      )}
      {panel}

      <ol ref={log} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-ink/60 p-4">
        {!shown.length && <li className="m-auto text-center text-sm text-night/55">{q ? 'No message matches.' : `No messages yet. Say hello to ${name}.`}</li>}
        {shown.map((m, i) => (
          <li key={m.key} className={`flex flex-col ${i === 0 ? 'mt-auto' : ''}`}>
            {m.at.slice(0, 10) !== shown[i - 1]?.at.slice(0, 10) && <p className="my-2 self-center rounded-full bg-white px-3 py-0.5 text-[11px] font-semibold text-night/50">{dayLabel(m.at)}</p>}
            {!q && m.key === firstNew && <p className="my-2 self-center rounded-full bg-mint/50 px-3 py-0.5 text-[11px] font-semibold">New messages</p>}
            <div className={`max-w-[85%] sm:max-w-[72%] ${m.mine ? 'self-end' : 'self-start'}`}>
              <div className={`space-y-2 rounded-2xl px-4 py-2.5 text-sm ${m.mine ? 'rounded-br-md bg-night text-ink' : 'rounded-bl-md border border-night/8 bg-white'}`}>
                {m.text && <p className="break-words whitespace-pre-wrap"><Marked text={m.text} q={q} /></p>}
                {m.files?.length > 0 && <div className="min-w-56 text-night"><FileList files={m.files} /></div>}
              </div>
              <p className={`mt-0.5 flex items-center gap-1 px-2 text-[11px] text-night/45 ${m.mine ? 'justify-end' : ''}`}>
                {clock(m.at)}
                {m.mine && (m.seen ? <><CheckCheck size={14} aria-hidden className="text-mint-deep" /> Read</> : <><Check size={14} aria-hidden /> Sent</>)}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <form onSubmit={send} className="space-y-2 border-t border-night/8 p-3">
        {error && <p role="alert" className="text-xs font-medium text-[#a4452b]">{error}</p>}
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {files.map((f) => (
              <li key={f.fileId} className="flex max-w-full items-center gap-2 rounded-full bg-night/6 py-1 pr-1 pl-3 text-xs">
                <span className="truncate">{f.name} ({sizeText(f.size)})</span>
                <button type="button" onClick={() => setFiles(files.filter((x) => x.fileId !== f.fileId))} aria-label={`Remove ${f.name}`} className={`grid size-5 place-items-center rounded-full bg-white ${ring}`}><X size={11} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        {emoji && <div className="flex flex-wrap gap-0.5 rounded-2xl border border-night/8 p-2">{EMOJI.map((x) => <button key={x} type="button" onClick={() => add(x)} className={`${round} !size-9 text-xl`}>{x}</button>)}</div>}
        <div className="flex items-end gap-1.5">
          <button type="button" onClick={() => setEmoji(!emoji)} aria-expanded={emoji} aria-label="Emoji" className={`${round} !size-11`}><Smile size={19} aria-hidden /></button>
          <label className={`${round} !size-11 cursor-pointer focus-within:outline-2 focus-within:outline-mint-deep`}>
            <Paperclip size={18} aria-hidden /><span className="sr-only">Attach files</span>
            <input type="file" multiple accept={MATERIAL_ACCEPT} className="sr-only" onChange={(e) => { attach([...e.target.files]); e.target.value = '' }} />
          </label>
          <textarea ref={input} rows={1} value={draft} onChange={(e) => onDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e) }} aria-label={`Message to ${name}`} placeholder="Write a message" className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-3xl border border-night/10 px-5 py-2.5 text-base outline-none focus:border-night sm:text-sm" />
          <button type="submit" disabled={!draft.trim() && !files.length} aria-label="Send" className={`grid size-11 shrink-0 place-items-center rounded-full bg-night text-mint disabled:opacity-35 ${ring}`}><SendHorizontal size={18} aria-hidden /></button>
        </div>
      </form>
    </>
  )
}

export const frame = 'grid h-[calc(100svh-13rem)] min-h-112 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden rounded-3xl border border-night/8 bg-white lg:h-[calc(100svh-9rem)] lg:grid-cols-[20rem_minmax(0,1fr)]'
