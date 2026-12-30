/* Look at a resource, question or collection before reusing it. Details, history and the actions allowed. */
import { Archive, Copy, Download, ExternalLink, FolderInput, Pencil, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Drawer, Tabs } from '../../../../components/portal/ui'
import { TYPE_NAMES, keyText } from '../../../../assessments/model'
import { QuestionBody } from '../../../../assessments/Player'
import { COLLECTION_KINDS, KINDS, dateText, formatOf, isMine, newItem, sizeText } from '../../../../contentbank/model'
import { Preview as ItemPreview } from '../../../../content/Viewer'
import { TYPES } from '../../../../content/model'
import { blobOf, me, restoreVersion, usesOf } from '../../services/contentBank'
import { readFile } from '../../services/teacherApi'
import { confirm } from '../../services/notify'
import { classTitle } from '../../lib/classes'
import { Chip, link, note } from '../kit'
import { KindIcon, accessText } from './parts'

const files = { read: readFile }

function FileView({ r }) {
  const [state, setState] = useState({ loading: true })
  useEffect(() => {
    let url = ''
    let live = true
    setState({ loading: true })
    blobOf(r).then(async (blob) => {
      if (!blob) return live && setState({ missing: true })
      const text = ['code', 'dataset', 'document'].includes(r.kind) && /\.(txt|md|csv|tsv|json|py|js|jsx|ts|java|c|cpp|h|sql|html|css|sh|r|ipynb)$/i.test(r.name) ? (await blob.text()).slice(0, 4000) : ''
      if (!live) return
      url = URL.createObjectURL(blob)
      setState({ url, text })
    }).catch(() => live && setState({ missing: true }))
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [r.fileId, r.data]) // eslint-disable-line react-hooks/exhaustive-deps

  if (state.loading) return <div role="status" aria-label="Loading preview" className="h-40 animate-pulse rounded-2xl bg-night/5" />
  if (state.missing) return <p className="rounded-2xl bg-night/5 p-4 text-sm">The file is not stored in this browser, so it cannot be previewed here.</p>
  return (
    <div className="space-y-3">
      {r.kind === 'image' || r.kind === 'diagram' && /\.svg$/i.test(r.name) ? <img src={state.url} alt={r.title} className="max-h-96 w-full rounded-2xl border border-night/8 object-contain" />
        : r.kind === 'pdf' ? <iframe title={r.title} src={state.url} className="h-96 w-full rounded-2xl border border-night/10" />
          : r.kind === 'video' ? <video controls src={state.url} className="w-full rounded-2xl bg-night" />
            : r.kind === 'audio' ? <audio controls src={state.url} className="w-full" />
              : state.text ? <pre className="max-h-80 overflow-auto rounded-2xl bg-night/5 p-4 text-xs leading-relaxed">{state.text}</pre>
                : <p className="rounded-2xl bg-night/5 p-4 text-sm">{formatOf(r)} files cannot be previewed in the browser. Download it to open it.</p>}
      <a href={state.url} download={r.name} className={`inline-flex items-center gap-1.5 ${link}`}><Download size={14} aria-hidden /> Download {r.name}</a>
    </div>
  )
}

function Body({ r }) {
  if (r.kind === 'link') return <a href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-night/10 p-4 text-sm break-all hover:border-night/35"><ExternalLink size={16} aria-hidden className="shrink-0" />{r.url}</a>
  if (['note', 'activity', 'discussion'].includes(r.kind)) return <ItemPreview item={{ ...newItem(r), id: r.id }} files={files} />
  return <FileView r={r} />
}

const Details = ({ rows }) => <dl className="divide-y divide-night/6 text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-night/55">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>

function History({ t, x }) {
  if (!x.versions?.length) return <p className={note}>No earlier versions. One is kept each time this is changed (the last ten).</p>
  return (
    <ul className="divide-y divide-night/8 text-sm">
      {x.versions.map((v) => (
        <li key={v.n} className="flex items-center justify-between gap-3 py-3">
          <span><span className="block font-medium">Version {v.n}: {v.title ?? v.text}</span><span className={note}>{dateText(v.at)}. Replaced by {v.by}: {v.note.toLowerCase()}.</span></span>
          {isMine(x, me) && <button type="button" className={link} onClick={async () => await confirm(`Restore version ${v.n}?`, 'The current state is kept in the history.', 'Restore') && restoreVersion(t, x, v)}>Restore</button>}
        </li>
      ))}
    </ul>
  )
}

export default function Preview({ t, x, classes, resources, questions, actions, onClose }) {
  const [tab, setTab] = useState('preview')
  const mine = isMine(x, me)
  const uses = t === 'r' ? usesOf(classes, x.id) : []
  const btn = (label, Icon, run, variant = 'light') => <Button variant={variant} onClick={run}><Icon size={15} aria-hidden /> {label}</Button>
  const held = t === 'c' ? x.items.map((i) => ({ ...i, x: (i.t === 'r' ? resources : questions).find((y) => y.id === i.id) })).filter((i) => i.x) : []

  return (
    <Drawer wide title={x.title ?? 'Question'} onClose={onClose}>
      <div className="space-y-4">
        <p className={`flex flex-wrap items-center gap-2 ${note}`}>
          <Chip>{t === 'r' ? KINDS[x.kind] : t === 'q' ? TYPE_NAMES[x.type] : COLLECTION_KINDS[x.kind]}</Chip>
          {mine ? <span>Yours, {accessText(x).toLowerCase() === 'private' ? 'private' : `shared with ${accessText(x)}`}</span> : <span>Created by {x.ownerName}</span>}
          {x.copiedFrom && <span>Copied from {x.copiedFrom.ownerName}</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {!x.archivedAt && t === 'r' && btn('Add to a course', FolderInput, () => actions.use([x]), 'dark')}
          {!x.archivedAt && t === 'c' && btn('Add to a course', FolderInput, () => actions.use(held.filter((i) => i.t === 'r').map((i) => i.x), x.title), 'dark')}
          {mine && !x.archivedAt && btn('Edit', Pencil, () => actions.edit(x))}
          {mine && !x.archivedAt && btn('Share', Share2, () => actions.share([x]))}
          {mine && !x.archivedAt && btn('Archive', Archive, () => { actions.archive([x]); onClose() })}
          {!x.archivedAt && btn(mine ? 'Duplicate' : 'Copy to my library', Copy, () => { actions.copy(x); onClose() })}
        </div>
        <Tabs label="Preview sections" value={tab} onChange={setTab} options={[['preview', 'Preview'], ['details', 'Details'], ...(t === 'c' ? [] : [['history', `History (${x.versions?.length ?? 0})`]])]} />

        {tab === 'preview' && t === 'r' && <Body r={x} />}
        {tab === 'preview' && t === 'q' && (
          <div className="space-y-3 text-sm">
            <QuestionBody q={x} />
            {x.options?.length > 0 && <ul className="space-y-1">{x.options.map((o, i) => { const right = Array.isArray(x.answer) ? x.answer.includes(i) : x.answer === i; return <li key={i} className={`rounded-xl px-3 py-2 ${right ? 'bg-success/25 font-medium' : 'bg-night/4'}`}>{o}{right && ' (correct)'}</li> })}</ul>}
            {x.starter && <pre className="overflow-auto rounded-2xl bg-night/5 p-3 text-xs">{x.starter}</pre>}
            {!x.options?.length && keyText(x) && <div><p className={note}>{['short', 'long', 'code', 'written'].includes(x.type) ? 'Model answer' : 'Answer'}</p><p className="mt-1 rounded-2xl bg-success/20 p-3 whitespace-pre-wrap">{keyText(x)}</p></div>}
            {x.explanation && <p className={note}>Explanation: {x.explanation}</p>}
          </div>
        )}
        {tab === 'preview' && t === 'c' && (
          <ul className="divide-y divide-night/8">
            {held.map((i) => (
              <li key={i.t + i.id} className="flex items-center gap-3 py-3 text-sm">
                <KindIcon kind={i.t === 'r' ? i.x.kind : 'question'} />
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => actions.open(i.t, i.x)}><span className="block truncate font-medium">{i.x.title ?? i.x.text}</span><span className={note}>{i.t === 'r' ? KINDS[i.x.kind] : TYPE_NAMES[i.x.type]}</span></button>
              </li>
            ))}
            {!held.length && <li className={`py-6 ${note}`}>Nothing in this collection that you can see.</li>}
          </ul>
        )}
        {tab === 'details' && (
          <>
            {x.description && <p className="text-sm whitespace-pre-wrap">{x.description}</p>}
            <Details rows={[['Subject', x.subject], ['Topic', x.topic], ['Difficulty', x.level], ['Marks', t === 'q' && x.marks], ['Format', t === 'r' && formatOf(x)], ['File size', t === 'r' && x.size ? sizeText(x.size) : ''],
              [t === 'r' && x.fileId ? 'Uploaded' : 'Created', dateText(x.created)], ['Modified', dateText(x.updated)], ['Last used', dateText(x.usedAt)], ['Creator', x.ownerName], ['Shared with', accessText(x)], ['Tags', (x.tags ?? []).join(', ')]]} />
            {uses.length > 0 && <div><p className="mb-1 text-sm font-semibold">Linked in course materials</p><ul className="text-sm">{uses.map(({ cls, module, item }) => <li key={item.id} className="py-1">{classTitle(cls)}, {module.title} ({TYPES[item.type].short.toLowerCase()}, {item.status})</li>)}</ul></div>}
          </>
        )}
        {tab === 'history' && <History t={t} x={x} />}
      </div>
    </Drawer>
  )
}
