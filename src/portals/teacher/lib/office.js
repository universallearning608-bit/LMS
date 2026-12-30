/* Word (.docx), Excel (.xlsx) and CSV files, made and read in the browser with no extra packages.
   A docx or xlsx is a zip of XML files; we write it uncompressed, which Word and Excel accept. */
const enc = new TextEncoder()
const dec = new TextDecoder()
export const xml = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const table = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (bytes) => {
  let c = 0xffffffff
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export function zip(files, type) {
  const parts = []
  const central = []
  let offset = 0
  for (const [name, text] of Object.entries(files)) {
    const path = enc.encode(name)
    const data = enc.encode(text)
    const crc = crc32(data)
    const local = new DataView(new ArrayBuffer(30))
    ;[[0, 0x04034b50, 4], [4, 20, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, path.length, 2]].forEach(([at, v, n]) => local[n === 4 ? 'setUint32' : 'setUint16'](at, v, true))
    const entry = new DataView(new ArrayBuffer(46))
    ;[[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, path.length, 2], [42, offset, 4]].forEach(([at, v, n]) => entry[n === 4 ? 'setUint32' : 'setUint16'](at, v, true))
    parts.push(local.buffer, path, data)
    central.push(entry.buffer, path)
    offset += 30 + path.length + data.length
  }
  const size = central.reduce((n, p) => n + p.byteLength, 0)
  const end = new DataView(new ArrayBuffer(22))
  const count = Object.keys(files).length
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, count, true)
  end.setUint16(10, count, true)
  end.setUint32(12, size, true)
  end.setUint32(16, offset, true)
  return new Blob([...parts, ...central, end.buffer], { type })
}

/* one file out of a zip, as text */
export async function unzipText(buffer, wanted) {
  const view = new DataView(buffer)
  let end = buffer.byteLength - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('not a zip')
  let at = view.getUint32(end + 16, true)
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const method = view.getUint16(at + 10, true)
    const size = view.getUint32(at + 20, true)
    const nameLength = view.getUint16(at + 28, true)
    const local = view.getUint32(at + 42, true)
    if (dec.decode(new Uint8Array(buffer, at + 46, nameLength)) === wanted) {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
      const data = new Uint8Array(buffer, start, size)
      if (method === 0) return dec.decode(data)
      return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
    }
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  throw new Error('file missing')
}

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const rels = (target) => `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="${target}"/></Relationships>`
const types = (overrides) => `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${overrides.map(([p, t]) => `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join('')}</Types>`

/* blocks: {title} | {text, bold, center} | {table: rows, header: true} */
export function docx(blocks) {
  const run = (text, bold, size) => `<w:r><w:rPr>${bold ? '<w:b/>' : ''}${size ? `<w:sz w:val="${size}"/>` : ''}</w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r>`
  const para = (text, { bold, size, center } = {}) => `<w:p><w:pPr>${center ? '<w:jc w:val="center"/>' : ''}</w:pPr>${run(text, bold, size)}</w:p>`
  const line = (side) => `<w:${side} w:val="single" w:sz="6" w:color="888888"/>`
  const grid = (rows, header) => `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(line).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${rows[0].map(() => `<w:gridCol w:w="${Math.floor(9000 / rows[0].length)}"/>`).join('')}</w:tblGrid>${rows.map((r, i) => `<w:tr>${header && i === 0 ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${r.map((c) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>${para(c, { bold: header && i === 0 })}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl><w:p/>`
  const body = blocks.map((b) => (b.table ? grid(b.table, b.header) : b.title ? para(b.title, { bold: true, size: 32, center: b.center }) : para(b.text, b))).join('')
  return zip({
    '[Content_Types].xml': types([['/word/document.xml', 'wordprocessingml.document.main']]),
    '_rels/.rels': rels('word/document.xml'),
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="${W}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`,
  }, DOCX)
}

export const rosterHeader = ['Student Name', 'Roll Number', 'Email', 'Registration ID', 'Department', 'Programme', 'Semester']
const sample = [['Rahul Sharma', '2026001', 'rahul@example.com', 'REG2026001', 'Computer Science', 'B.Tech CSE', '3'], ['Priya Singh', '2026002', 'priya@example.com', 'REG2026002', 'Computer Science', 'B.Tech CSE', '3']]
const blank = (n) => Array.from({ length: n }, () => rosterHeader.map(() => ''))

export const rosterTemplate = (kind = 'docx') => {
  if (kind === 'xlsx') return xlsx([rosterHeader, ...sample])
  if (kind === 'csv') return csv([rosterHeader, ...sample])
  return docx([
    { title: 'Student list' },
    { text: 'Type one student in each row. Keep the first row (the headings) as it is. Registration ID, Department, Programme and Semester may be left empty.' },
    { text: 'Example: Rahul Sharma | 2026001 | rahul@example.com | REG2026001' },
    { text: 'Need more rows? Click in the last cell and press Tab. Save as .docx, then upload it in your class.' },
    { table: [rosterHeader, ...blank(60)], header: true },
  ])
}

async function docxGrids(buffer) {
  const doc = new DOMParser().parseFromString(await unzipText(buffer, 'word/document.xml'), 'application/xml')
  const all = (node, tag) => [...node.getElementsByTagNameNS(W, tag)]
  const cellText = (cell) => all(cell, 'p').map((p) => all(p, 't').map((t) => t.textContent).join('')).join(' ').trim()
  return all(doc, 'tbl').map((tbl) => all(tbl, 'tr').map((tr) => all(tr, 'tc').map(cellText)))
}

async function xlsxGrids(buffer, number = 1) {
  const parse = (text) => new DOMParser().parseFromString(text, 'application/xml')
  const tags = (node, tag) => [...node.getElementsByTagName(tag)]
  const shared = await unzipText(buffer, 'xl/sharedStrings.xml').then((t) => tags(parse(t), 'si').map((si) => tags(si, 't').map((x) => x.textContent).join('')), () => [])
  const sheet = parse(await unzipText(buffer, `xl/worksheets/sheet${number}.xml`))
  return [tags(sheet, 'row').map((row) => {
    const cells = []
    for (const c of tags(row, 'c')) {
      const letters = (c.getAttribute('r') ?? '').replace(/\d/g, '')
      const at = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : cells.length
      const value = c.getAttribute('t') === 'inlineStr' ? tags(c, 't').map((x) => x.textContent).join('') : tags(c, 'v')[0]?.textContent ?? ''
      cells[at] = c.getAttribute('t') === 's' ? shared[Number(value)] ?? '' : value
    }
    return Array.from(cells, (v) => (v ?? '').trim())
  })]
}

/* for on-screen previews: every sheet of a workbook, and a Word file's paragraphs and tables in order */
export async function sheetGrids(buffer) {
  const out = [...(await xlsxGrids(buffer))]
  for (let n = 2; n <= 20; n++) {
    const more = await xlsxGrids(buffer, n).catch(() => null)
    if (!more) break
    out.push(...more)
  }
  return out
}

export async function docBlocks(buffer) {
  const doc = new DOMParser().parseFromString(await unzipText(buffer, 'word/document.xml'), 'application/xml')
  const all = (node, tag) => [...node.getElementsByTagNameNS(W, tag)]
  const words = (p) => all(p, 't').map((t) => t.textContent).join('')
  const body = all(doc, 'body')[0]
  return [...(body?.children ?? [])].flatMap((el) => {
    if (el.localName === 'p') return words(el) ? [{ text: words(el) }] : []
    if (el.localName === 'tbl') return [{ table: all(el, 'tr').map((tr) => all(tr, 'tc').map((tc) => all(tc, 'p').map(words).join(' ').trim())) }]
    return []
  })
}

const columns = { name: /name/, register: /roll|student ?id|^id$|register|registration (number|no)/, regId: /regist(ration)? ?id|reg id/, email: /mail/, department: /depart/, programme: /program/, semester: /semester/, phone: /phone|mobile/ }

/* students from a .docx, .xlsx or .csv file: any table with name and student ID headings */
export async function readRoster(file) {
  const type = file.name.toLowerCase().split('.').pop()
  const grids = type === 'docx' ? await docxGrids(await file.arrayBuffer()) : type === 'xlsx' ? await xlsxGrids(await file.arrayBuffer()) : [parseCsv(await file.text())]
  const rows = []
  let found = false
  for (const grid of grids) {
    const headAt = grid.findIndex((r) => r.some((h) => columns.name.test(String(h).toLowerCase())) && r.some((h) => columns.register.test(String(h).toLowerCase().trim())))
    if (headAt < 0) continue
    found = true
    const head = grid[headAt].map((h) => String(h ?? '').toLowerCase().trim())
    for (const r of grid.slice(headAt + 1)) {
      const row = Object.fromEntries(Object.entries(columns).map(([k, re]) => [k, String(r[head.findIndex((h) => re.test(h))] ?? '').trim()]))
      if (Object.values(row).some(Boolean)) rows.push(row)
    }
  }
  if (!found) throw new Error('no table')
  return rows
}

export function xlsx(rows) {
  const col = (i) => (i >= 26 ? col(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))
  const cell = (v, r, c) => typeof v === 'number' && Number.isFinite(v)
    ? `<c r="${col(c)}${r + 1}"><v>${v}</v></c>`
    : `<c r="${col(c)}${r + 1}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`
  return zip({
    '[Content_Types].xml': types([['/xl/workbook.xml', 'spreadsheetml.sheet.main'], ['/xl/worksheets/sheet1.xml', 'spreadsheetml.worksheet']]),
    '_rels/.rels': rels('xl/workbook.xml'),
    'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i, c)).join('')}</row>`).join('')}</sheetData></worksheet>`,
  }, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}

/* a leading = + - @ would run as a formula when the CSV is opened, so it is quoted off */
export const csv = (rows) => new Blob(['\ufeff' + rows.map((r) => r.map((v) => {
  const s = typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : String(v ?? '')
  return `"${s.replace(/"/g, '""')}"`
}).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })

export function parseCsv(text) {
  const rows = [[]]
  let value = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') value += text[++i]
      else if (c === '"') quoted = false
      else value += c
    } else if (c === '"') quoted = true
    else if (c === ',' || c === '\t') { rows.at(-1).push(value); value = '' }
    else if (c === '\n') { rows.at(-1).push(value); value = ''; rows.push([]) }
    else if (c !== '\r' && c !== '\ufeff') value += c
  }
  rows.at(-1).push(value)
  return rows.filter((r) => r.some(Boolean))
}

export function download(name, blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim()
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
