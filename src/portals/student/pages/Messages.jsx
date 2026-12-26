import { SendHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Card, ring } from '../components/ui'
import { threads } from '../data'

export default function Messages() {
  const [all, setAll] = useState(threads)
  const [id, setId] = useState(threads[0].id)
  const [text, setText] = useState('')
  const thread = all.find((t) => t.id === id)

  const send = (event) => {
    event.preventDefault()
    if (!text.trim()) return
    setAll((list) => list.map((t) => (t.id === id ? { ...t, messages: [...t.messages, ['me', text.trim()]] } : t)))
    setText('')
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[18rem_1fr]">
      <ul className="flex gap-2 max-lg:overflow-x-auto lg:flex-col">
        {all.map((t) => (
          <li key={t.id} className="max-lg:shrink-0">
            <button type="button" aria-pressed={t.id === id} onClick={() => setId(t.id)} className={`w-full rounded-2xl border border-night/6 bg-white px-4 py-3 text-left aria-pressed:border-night ${ring}`}>
              <span className="block text-sm font-semibold">{t.with}</span>
              <span className="block text-xs text-night/55">{t.about}</span>
            </button>
          </li>
        ))}
      </ul>
      <Card className="flex min-h-[26rem] flex-col">
        <h2 className="border-b border-night/8 pb-3 font-semibold">{thread.with}</h2>
        <ul aria-live="polite" className="flex flex-1 flex-col justify-end gap-2 py-4">
          {thread.messages.map(([from, body], i) => (
            <li key={i} className={`max-w-[80%] rounded-3xl px-4 py-2.5 text-sm break-words ${from === 'me' ? 'self-end rounded-br-md bg-night text-ink' : 'self-start rounded-bl-md bg-ink'}`}>{body}</li>
          ))}
        </ul>
        <form onSubmit={send} className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} aria-label={`Message to ${thread.with}`} placeholder="Write a message" className="h-12 min-w-0 flex-1 rounded-full border border-night/10 px-5 text-base outline-none focus:border-night sm:text-sm" />
          <button type="submit" disabled={!text.trim()} aria-label="Send" className={`grid size-12 shrink-0 place-items-center rounded-full bg-night text-mint disabled:opacity-35 ${ring}`}><SendHorizontal size={18} aria-hidden /></button>
        </form>
      </Card>
    </div>
  )
}
