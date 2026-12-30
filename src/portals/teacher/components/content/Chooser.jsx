/* "What would you like to create?": pick a kind, then only that kind's options appear. */
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { ring } from '../../../../components/portal/ui'
import { ICONS } from '../../../../content/icons'
import { TYPES, blankItem } from '../../../../content/model'

const set = (patch) => () => patch

const choices = {
  note: { ask: 'How do you want to give the notes?', options: [
    ['Write them here', 'Headings, tables, images, equations, diagrams and PDF download', set({ source: 'write' })], ['Upload a PDF', 'Share notes you already have', set({ source: 'file' })]] },
  video: { ask: 'Where is the lecture?', options: [
    ['Upload a recording', 'MP4, WebM or MOV, with chapters and transcript', set({ source: 'file' })], ['Paste a video link', 'YouTube or a direct video address', set({ source: 'link' })]] },
  resource: { ask: 'What are you sharing?', options: [
    ['Upload a file', 'PDF, slides, Word, Excel or a research paper', set({ kind: 'file' })], ['Add a web link', 'An article, tool or website', set({ kind: 'link' })]] },
  activity: { ask: 'What should students do?', options: [
    ['Flashcards', 'Turn cards to revise terms', set({ kind: 'flashcards' })], ['Matching', 'Pair each item with its answer', set({ kind: 'matching' })],
    ['Coding exercise', 'Write code and run your test cases', set({ kind: 'coding' })], ['Simulation', 'Step through an algorithm', set({ kind: 'simulation' })]] },
  discussion: { ask: 'What kind of conversation?', options: [
    ['Discussion prompt', 'Students reply and read each other', set({ kind: 'discussion' })], ['Student questions', 'Collect doubts on a topic', set({ kind: 'question' })], ['Reflection', 'Private answers only you read', set({ kind: 'reflection' })]] },
}

export default function Chooser({ onPick }) {
  const [type, setType] = useState('')
  const start = (patch) => onPick({ ...blankItem(type), ...patch() })
  return (
    <div>
      <div role="group" aria-label="Kind of content" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(TYPES).map(([key, t]) => {
          const Icon = ICONS[key]
          return (
            <button key={key} type="button" aria-pressed={type === key} onClick={() => setType(type === key ? '' : key)} className={`group flex items-start gap-3 rounded-2xl border border-night/10 bg-white p-4 text-left transition-colors hover:border-night/40 aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-night text-mint group-aria-pressed:bg-white/12"><Icon size={19} aria-hidden /></span>
              <span><span className="block text-sm font-semibold">{t.label}</span><span className="mt-0.5 block text-xs opacity-60">{t.blurb}</span></span>
            </button>
          )
        })}
      </div>
      {type && (
        <div key={type} className="mt-3 rounded-2xl bg-night/4 p-4">
          <p className="mb-2 text-sm font-semibold">{choices[type].ask}</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {choices[type].options.map(([label, hint, patch]) => (
              <button key={label} type="button" onClick={() => start(patch)} className={`flex items-center justify-between gap-3 rounded-2xl border border-night/10 bg-white px-4 py-3 text-left hover:border-night ${ring}`}>
                <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-night/55">{hint}</span></span>
                <ArrowRight size={15} aria-hidden className="shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
