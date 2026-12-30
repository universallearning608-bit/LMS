/* Notes are stored as a small, safe subset of HTML. Equations and diagrams are stored as their source text
   (data-tex, data-diagram) and drawn when shown. */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const symbols = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', sigma: 'σ', phi: 'φ', omega: 'ω', Delta: 'Δ', Sigma: 'Σ', Omega: 'Ω', Theta: 'Θ', sum: '∑', prod: '∏', int: '∫', infty: '∞', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', times: '×', cdot: '·', pm: '±', to: '→', rightarrow: '→', in: '∈', forall: '∀', exists: '∃', partial: '∂', nabla: '∇', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', ldots: '…' }
const words = new Set(['log', 'ln', 'sin', 'cos', 'tan', 'max', 'min', 'lim', 'exp'])

/* a small part of LaTeX to MathML: fractions, roots, powers, subscripts, Greek letters and common symbols */
export function toMathML(tex) {
  const tokens = String(tex).match(/\\[a-zA-Z]+|\\.|\d+(\.\d+)?|\S/g) ?? []
  let at = 0
  const group = () => {
    if (tokens[at] !== '{') return atom()
    at++
    let out = ''
    while (at < tokens.length && tokens[at] !== '}') out += scripted()
    at++
    return `<mrow>${out}</mrow>`
  }
  const atom = () => {
    const t = tokens[at++]
    if (t == null) return '<mrow></mrow>'
    if (t === '{') { at--; return group() }
    if (t === '\\frac') { const a = group(); return `<mfrac>${a}${group()}</mfrac>` }
    if (t === '\\sqrt') return `<msqrt>${group()}</msqrt>`
    if (t.startsWith('\\')) {
      const name = t.slice(1)
      if (symbols[name]) return /[a-zA-Z]/.test(name) && symbols[name].match(/\p{L}/u) ? `<mi>${symbols[name]}</mi>` : `<mo>${symbols[name]}</mo>`
      return words.has(name) ? `<mi>${name}</mi>` : `<mtext>${esc(name)}</mtext>`
    }
    if (/^\d/.test(t)) return `<mn>${t}</mn>`
    return /[a-zA-Z]/.test(t) ? `<mi>${t}</mi>` : `<mo>${esc(t)}</mo>`
  }
  const scripted = () => {
    let base = atom()
    let sub = ''
    let sup = ''
    while (tokens[at] === '^' || tokens[at] === '_') { if (tokens[at++] === '^') sup = group(); else sub = group() }
    if (sub && sup) return `<msubsup>${base}${sub}${sup}</msubsup>`
    if (sup) return `<msup>${base}${sup}</msup>`
    return sub ? `<msub>${base}${sub}</msub>` : base
  }
  let out = ''
  while (at < tokens.length) out += scripted()
  return `<math xmlns="http://www.w3.org/1998/Math/MathML">${out}</math>`
}

/* lines like "Root -> Left child: smaller" become a top-down flow diagram */
export function toDiagram(source) {
  const nodes = []
  const edges = []
  const add = (n) => { if (!nodes.includes(n)) nodes.push(n); return nodes.indexOf(n) }
  for (const line of String(source).split('\n')) {
    const [path, label = ''] = line.split(':')
    const parts = path.split('->').map((x) => x.trim()).filter(Boolean)
    if (parts.length === 1) add(parts[0])
    for (let i = 1; i < parts.length; i++) edges.push([add(parts[i - 1]), add(parts[i]), label.trim()])
  }
  if (!nodes.length) return ''
  const level = nodes.map(() => 0)
  for (let pass = 0; pass < nodes.length; pass++) for (const [a, b] of edges) if (a < b && level[b] <= level[a]) level[b] = level[a] + 1
  const rows = []
  level.forEach((l, i) => (rows[l] ??= []).push(i))
  const W = 160
  const width = Math.max(...rows.map((r) => r.length)) * W
  const pos = []
  rows.forEach((r, y) => r.forEach((n, x) => { pos[n] = [(width - r.length * W) / 2 + x * W + W / 2, y * 90 + 25] }))
  const lines = edges.map(([a, b, label]) => {
    const [x1, y1] = pos[a]
    const [x2, y2] = pos[b]
    const down = y2 >= y1 ? 1 : -1
    return `<path d="M${x1} ${y1 + 19 * down}L${x2} ${y2 - 19 * down}" stroke="#15161a" stroke-opacity=".4" fill="none"/><circle cx="${x2}" cy="${y2 - 19 * down}" r="3" fill="#15161a"/>${label ? `<text x="${(x1 + x2) / 2 + 6}" y="${(y1 + y2) / 2 + 4}" font-size="11" fill="#666">${esc(label)}</text>` : ''}`
  }).join('')
  const boxes = nodes.map((n, i) => `<rect x="${pos[i][0] - 72}" y="${pos[i][1] - 19}" width="144" height="38" rx="12" fill="#eafaf3" stroke="#4fc39a"/><text x="${pos[i][0]}" y="${pos[i][1] + 4}" text-anchor="middle" font-size="12" fill="#15161a">${esc(n.length > 22 ? `${n.slice(0, 21)}…` : n)}</text>`).join('')
  return `<svg viewBox="0 0 ${width} ${rows.length * 90 - 40}" width="${width}" style="max-width:100%;height:auto" role="img" aria-label="Diagram">${lines}${boxes}</svg>`
}

const allowed = new Set('P BR DIV SPAN H2 H3 H4 B STRONG I EM U S UL OL LI BLOCKQUOTE PRE CODE A IMG TABLE THEAD TBODY TR TH TD HR FIGURE'.split(' '))
const dropped = new Set('SCRIPT STYLE IFRAME OBJECT EMBED SVG MATH TEMPLATE META LINK'.split(' '))
const keep = { A: ['href'], IMG: ['src', 'alt'], SPAN: ['data-tex'], FIGURE: ['data-diagram'], TD: ['colspan'], TH: ['colspan'] }

/* every tag and attribute not listed is removed, so pasted or saved text cannot run anything */
export function clean(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const walk = (el) => {
    for (const child of [...el.children]) {
      const tag = child.tagName.toUpperCase()
      if (dropped.has(tag)) { child.remove(); continue }
      if (child.hasAttribute('data-tex') || child.hasAttribute('data-diagram')) child.textContent = ''
      walk(child)
      if (!allowed.has(tag)) { child.replaceWith(...child.childNodes); continue }
      for (const a of [...child.attributes]) if (!keep[tag]?.includes(a.name)) child.removeAttribute(a.name)
      if (child.hasAttribute('href') && !/^https?:\/\//i.test(child.getAttribute('href'))) child.removeAttribute('href')
      if (tag === 'A') { child.setAttribute('target', '_blank'); child.setAttribute('rel', 'noreferrer') }
      if (child.hasAttribute('src') && !/^(data:image\/(png|jpe?g|gif|webp);|https?:\/\/)/i.test(child.getAttribute('src'))) child.remove()
    }
  }
  walk(doc.body)
  return doc.body.innerHTML
}

export function draw(html) {
  const doc = new DOMParser().parseFromString(clean(html), 'text/html')
  for (const el of doc.querySelectorAll('[data-tex]')) { el.innerHTML = toMathML(el.getAttribute('data-tex')); el.setAttribute('contenteditable', 'false') }
  for (const el of doc.querySelectorAll('[data-diagram]')) { el.innerHTML = toDiagram(el.getAttribute('data-diagram')); el.setAttribute('contenteditable', 'false') }
  return doc.body.innerHTML
}

export const prose = 'text-[15px] leading-7 text-night/85 [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:font-display [&_h3]:text-base [&_h3]:font-semibold [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:border-mint-deep [&_blockquote]:pl-4 [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:bg-night [&_pre]:p-4 [&_pre]:text-sm [&_pre]:text-ink [&_a]:underline [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-2xl [&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-night/15 [&_td]:px-3 [&_td]:py-1.5 [&_th]:border [&_th]:border-night/15 [&_th]:bg-night/5 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_figure]:my-4 [&_figure]:flex [&_figure]:justify-center [&_[data-tex]]:mx-0.5 [&_[data-tex]]:text-lg'

/* opens the browser's print box, where "Save as PDF" makes the download */
export function printNotes(title, html) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  document.body.append(frame)
  const doc = frame.contentDocument
  doc.open()
  doc.write(`<!doctype html><title>${esc(title)}</title><style>body{font:12pt/1.6 system-ui,sans-serif;margin:24px;color:#15161a}img,svg{max-width:100%}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:6px 10px;text-align:left}pre{background:#f4f3f1;padding:12px;white-space:pre-wrap}figure{text-align:center}</style><h1>${esc(title)}</h1>${draw(html)}`)
  doc.close()
  setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000) }, 150)
}
