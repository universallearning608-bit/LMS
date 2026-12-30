/* A rich-text editor for study notes: headings, formatting, lists, tables, images, equations and diagrams. */
import { Bold, Heading2, Heading3, Image as ImageIcon, Italic, Link2, List, ListOrdered, Pilcrow, Quote, Sigma, Table2, Underline, Waypoints } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, ring } from '../../../../components/portal/ui'
import { clean, draw, prose, toDiagram, toMathML } from '../../../../content/rich'
import { field, link } from '../kit'
import { Area, FileField } from './parts'

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/\n/g, '&#10;')

/* shrink pictures so they fit in browser storage */
async function smallImage(file) {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, 900 / img.width)
  const canvas = Object.assign(document.createElement('canvas'), { width: img.width * scale, height: img.height * scale })
  const g = canvas.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.82)
}

export default function NoteFields({ cls, item, set, bare = false, label = 'Notes' }) {
  const area = useRef(null)
  const range = useRef(null)
  const [tool, setTool] = useState(null) // 'table' | 'math' | 'diagram' | 'link'
  const [value, setValue] = useState('')

  const upload = item.source === 'file'
  useEffect(() => { if (area.current) area.current.innerHTML = draw(item.html) }, [item.id, upload]) // eslint-disable-line react-hooks/exhaustive-deps
  const read = () => set({ html: clean(area.current.innerHTML) })
  const remember = () => {
    const s = window.getSelection()
    if (s.rangeCount && area.current.contains(s.anchorNode)) range.current = s.getRangeAt(0).cloneRange()
  }
  const back = () => {
    area.current.focus()
    if (!range.current) return
    const s = window.getSelection()
    s.removeAllRanges()
    s.addRange(range.current)
  }
  const run = (command, arg) => { back(); document.execCommand(command, false, arg); remember(); read() }
  const insert = (html) => { run('insertHTML', html); setTool(null); setValue('') }

  const tools = [
    ['Paragraph', Pilcrow, () => run('formatBlock', 'p')], ['Heading', Heading2, () => run('formatBlock', 'h2')], ['Subheading', Heading3, () => run('formatBlock', 'h3')],
    ['Bold', Bold, () => run('bold')], ['Italic', Italic, () => run('italic')], ['Underline', Underline, () => run('underline')],
    ['Bulleted list', List, () => run('insertUnorderedList')], ['Numbered list', ListOrdered, () => run('insertOrderedList')], ['Quote', Quote, () => run('formatBlock', 'blockquote')],
    ['Link', Link2, () => open('link', 'https://')], ['Table', Table2, () => open('table', '3 x 3')], ['Equation', Sigma, () => open('math', '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}')], ['Diagram', Waypoints, () => open('diagram', 'Start -> Check\nCheck -> Done: yes\nCheck -> Retry: no')],
  ]
  function open(name, start) { remember(); setTool(name); setValue(start) }

  const size = value.match(/^\s*(\d+)\s*[x×]\s*(\d+)\s*$/i)
  const ready = tool === 'table' ? size && +size[1] >= 1 && +size[1] <= 8 && +size[2] >= 1 && +size[2] <= 20 : tool === 'link' ? /^https?:\/\/\S+\.\S+/.test(value) : value.trim()
  const add = () => {
    if (!ready) return
    if (tool === 'math') insert(`<span data-tex="${attr(value)}" contenteditable="false">${toMathML(value)}</span>&nbsp;`)
    if (tool === 'diagram') insert(`<figure data-diagram="${attr(value)}" contenteditable="false">${toDiagram(value)}</figure><p><br></p>`)
    if (tool === 'table') {
      const [cols, rows] = [+size[1], +size[2]]
      insert(`<table><tbody>${Array.from({ length: rows }, (_, r) => `<tr>${Array.from({ length: cols }, (_, c) => (r ? '<td><br></td>' : `<th>Column ${c + 1}</th>`)).join('')}</tr>`).join('')}</tbody></table><p><br></p>`)
    }
    if (tool === 'link') { run('createLink', value); setTool(null) }
  }
  const tb = `grid size-9 place-items-center rounded-xl text-night/70 hover:bg-night/6 hover:text-night ${ring}`

  return (
    <div className="space-y-4">
      {!bare && <button type="button" className={link} onClick={() => set({ source: upload ? 'write' : 'file' })}>{upload ? 'Write the notes here instead' : 'Upload a PDF instead'}</button>}
      {!upload && <div className="rounded-3xl border border-night/10 bg-white">
        <div role="toolbar" aria-label="Formatting" className="sticky top-18 z-[5] flex flex-wrap items-center gap-0.5 rounded-t-3xl border-b border-night/8 bg-white p-2">
          {tools.map(([label, Icon, act]) => <button key={label} type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={act} className={tb}><Icon size={16} aria-hidden /></button>)}
          <label title="Image" className={`${tb} cursor-pointer focus-within:outline-2`}><ImageIcon size={16} aria-hidden /><span className="sr-only">Image</span>
            <input type="file" accept="image/*" className="sr-only" onClick={remember} onChange={async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) insert(`<img src="${await smallImage(f)}" alt="${attr(f.name)}"><p><br></p>`) }} />
          </label>
        </div>
        {tool && (
          <div className="space-y-2 border-b border-night/8 bg-night/3 p-3">
            {tool === 'diagram' || tool === 'math'
              ? <Area rows={tool === 'diagram' ? 4 : 2} aria-label={tool === 'math' ? 'Equation in LaTeX' : 'Diagram steps'} value={value} onChange={(e) => setValue(e.target.value)} className="!mt-0 font-mono" />
              : <input aria-label={tool === 'table' ? 'Columns x rows' : 'Web address'} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} className={`${field} !mt-0`} />}
            <p className="text-xs text-night/50">{{ math: 'LaTeX: \\frac{a}{b}, x^2, x_i, \\sqrt{x}, \\sum, \\le, Greek letters.', diagram: 'One link per line: A -> B, with an optional label after a colon.', table: 'Columns x rows, up to 8 x 20.', link: 'Select some text first, then add the address.' }[tool]}</p>
            {(tool === 'math' || tool === 'diagram') && value.trim() && <div className="flex justify-center rounded-2xl bg-white p-3 text-lg" dangerouslySetInnerHTML={{ __html: tool === 'math' ? toMathML(value) : toDiagram(value) }} />}
            <div className="flex gap-2"><Button disabled={!ready} onClick={add}>Insert</Button><Button variant="light" onClick={() => setTool(null)}>Cancel</Button></div>
          </div>
        )}
        <div ref={area} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label} onInput={read} onKeyUp={remember} onMouseUp={remember} onBlur={remember}
          onPaste={(e) => { const html = e.clipboardData.getData('text/html'); if (html) { e.preventDefault(); document.execCommand('insertHTML', false, clean(html)) } }}
          className={`min-h-80 px-5 py-3 outline-none sm:px-8 ${prose}`} />
      </div>}
      {!bare && <FileField cls={cls} item={item} set={set} accept=".pdf" label={upload ? 'Your notes as a PDF' : 'Attach a PDF version (optional)'} />}
    </div>
  )
}
