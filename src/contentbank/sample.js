/* Sample library so every screen has something on it. Colleagues and their material are made up.
   Sample files are small and held inline; real uploads go to the file store. */
import { newBankQuestion } from './model'

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString()
const dataUrl = (mime, text) => `data:${mime};charset=utf-8,${encodeURIComponent(text)}`

/* a one-page PDF with a few lines of text */
function pdf(lines) {
  const text = `BT /F1 14 Tf 56 780 Td 20 TL ${lines.map((l) => `(${l.replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ')} ET`
  const objects = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>', `<</Length ${text.length}>>stream\n${text}\nendstream`]
  let out = '%PDF-1.4\n'
  const at = objects.map((o, i) => { const here = out.length; out += `${i + 1} 0 obj${o}endobj\n`; return here })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
  return `data:application/pdf;base64,${btoa(out)}`
}
const svg = (boxes) => dataUrl('image/svg+xml', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" font-family="sans-serif" font-size="13"><rect width="320" height="180" fill="#fff"/>${boxes.map(([x, y, t]) => `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#15161a" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle">${t}</text>`).join('')}<path d="M145 52 95 98M175 52l50 46" stroke="#15161a" stroke-width="2"/></svg>`)

export function addContentBank(data, { faculty, tenant, educators }) {
  if (data.resources) return
  const owner = (id) => {
    const p = id === faculty.id ? faculty : educators.find((e) => e.id === id)
    return { owner: p.id, ownerName: p.name, department: p.department, institutionId: tenant.id }
  }
  const base = (id, who, days, more) => ({ id, ...owner(who), access: 'private', sharedWith: [], tags: [], versions: [], created: ago(days), updated: ago(Math.max(0, days - 2)), ...more })
  const file = (id, who, days, kind, name, url, more) => base(id, who, days, { kind, name, data: url, size: url.length, url: '', fileId: '', folderId: '', description: '', topic: '', subject: 'Data Structures', level: 'Medium', ...more })
  const me = faculty.id

  data.folders = [
    { id: 'fd-dsa', institutionId: tenant.id, owner: me, name: 'Data Structures', parentId: '' },
    { id: 'fd-trees', institutionId: tenant.id, owner: me, name: 'Trees', parentId: 'fd-dsa' },
    { id: 'fd-os', institutionId: tenant.id, owner: me, name: 'Operating Systems', parentId: '' },
  ]
  data.resources = [
    file('cb1', me, 2, 'pdf', 'avl-rotations.pdf', pdf(['AVL rotations', '', 'LL: rotate right.  RR: rotate left.', 'LR: rotate left on the child, then right.', 'RL: rotate right on the child, then left.']), { title: 'AVL rotations handout', description: 'One-page summary of the four rotation cases.', topic: 'Trees', tags: ['avl', 'handout'], folderId: 'fd-trees', access: 'department', usedAt: ago(1) }),
    file('cb2', me, 5, 'diagram', 'binary-tree.svg', svg([[160, 36, '50'], [80, 116, '30'], [240, 116, '70']]), { title: 'Binary search tree diagram', topic: 'Trees', tags: ['bst', 'diagram'] }),
    file('cb3', me, 9, 'code', 'stack.py', dataUrl('text/x-python', 'class Stack:\n    def __init__(self):\n        self.items = []\n\n    def push(self, item):\n        self.items.append(item)\n\n    def pop(self):\n        return self.items.pop()\n'), { title: 'Stack implementation in Python', topic: 'Stacks', tags: ['python', 'lab'], folderId: 'fd-dsa', level: 'Easy' }),
    file('cb4', me, 14, 'dataset', 'sorting-timings.csv', dataUrl('text/csv', 'n,bubble_ms,merge_ms\n100,1.2,0.2\n1000,96,2.4\n10000,9800,31\n'), { title: 'Sorting timings dataset', topic: 'Sorting', tags: ['lab', 'complexity'], folderId: 'fd-dsa' }),
    base('cb5', me, 20, { kind: 'link', title: 'VisuAlgo: binary search trees', url: 'https://visualgo.net/en/bst', description: 'Animated insert, search and delete.', subject: 'Data Structures', topic: 'Trees', tags: ['simulation'], folderId: '', level: 'Easy', size: 0, name: '', fileId: '' }),
    base('cb6', me, 30, { kind: 'note', title: 'Process states, short notes', description: 'The five states and the moves between them.', subject: 'Operating Systems', topic: 'Processes', tags: ['revision'], folderId: 'fd-os', level: 'Easy', size: 0, name: '', fileId: '', url: '', content: { source: 'write', html: '<h2>Process states</h2><p>A process is <b>new</b>, <b>ready</b>, <b>running</b>, <b>waiting</b> or <b>terminated</b>.</p><ul><li>Ready to running: the scheduler picks it.</li><li>Running to waiting: it asks for input or output.</li></ul>' } }),
    base('cb7', me, 45, { kind: 'activity', title: 'Queue terms flashcards', subject: 'Data Structures', topic: 'Queues', tags: ['revision'], folderId: 'fd-dsa', level: 'Easy', size: 0, name: '', fileId: '', url: '', description: 'Turn the cards to revise the key terms.', content: { kind: 'flashcards', instructions: '', cards: [{ id: 'k1', front: 'FIFO', back: 'First in, first out' }, { id: 'k2', front: 'Enqueue', back: 'Add at the rear' }] } }),
    file('cb8', me, 200, 'document', 'old-syllabus-notes.txt', dataUrl('text/plain', 'Notes from the previous regulation. Kept for reference.'), { title: 'Previous regulation notes', tags: ['old'], archivedAt: ago(40) }),

    file('cb9', 'f-arjun', 4, 'pdf', 'deadlock-conditions.pdf', pdf(['Deadlock: the four conditions', '', 'Mutual exclusion', 'Hold and wait', 'No pre-emption', 'Circular wait']), { title: 'Deadlock conditions summary', description: 'Coffman conditions with a prevention note for each.', subject: 'Operating Systems', topic: 'Deadlocks', tags: ['handout'], access: 'department' }),
    base('cb10', 'f-nisha', 12, { kind: 'link', title: 'PostgreSQL tutorial: joins', url: 'https://www.postgresql.org/docs/current/tutorial-join.html', description: 'Official introduction to joins.', subject: 'Database Systems', topic: 'SQL', tags: ['sql'], access: 'institution', size: 0, name: '', fileId: '', level: 'Easy', folderId: '' }),
    file('cb11', 'f-rahul', 25, 'dataset', 'graph-edges.csv', dataUrl('text/csv', 'from,to,weight\nA,B,4\nA,C,2\nC,B,1\nB,D,5\nC,D,8\n'), { title: 'Weighted graph for shortest paths', subject: 'Discrete Mathematics', topic: 'Graphs', tags: ['graphs'], access: 'users', sharedWith: [me] }),
    file('cb12', 'f-sana', 6, 'document', 'personal-draft.txt', dataUrl('text/plain', 'A private draft.'), { title: 'Private draft of a colleague' }),
  ]

  const q = (id, who, days, more) => base(id, who, days, { ...newBankQuestion('Data Structures'), id, ...more })
  data.bank ??= []
  for (const [i, x] of data.bank.entries()) Object.assign(x, { ...owner(me), access: 'private', sharedWith: [], tags: [], versions: [], explanation: '', created: ago(60 + i), updated: ago(60 + i), ...x })
  data.bank.push(
    q('q5', me, 8, { type: 'multi', topic: 'Stacks', text: 'Which of these use a stack?', options: ['Function calls', 'Undo history', 'Print queue', 'Breadth-first search'], answer: [0, 1], marks: 2, tags: ['applications'], explanation: 'Both need the latest item first.' }),
    q('q6', me, 8, { type: 'numerical', topic: 'Trees', text: 'What is the height of a complete binary tree with 15 nodes, counting edges?', options: [], answer: '3', tolerance: 0, marks: 2, tags: ['trees'] }),
    q('q7', me, 16, { type: 'matching', topic: 'Sorting', text: 'Match each algorithm with its average time.', options: [], answer: null, pairs: [{ left: 'Merge sort', right: 'O(n log n)' }, { left: 'Bubble sort', right: 'O(n^2)' }, { left: 'Counting sort', right: 'O(n + k)' }], marks: 3, tags: ['complexity'] }),
    q('q8', me, 22, { type: 'code', topic: 'Stacks', text: 'Write a function that checks whether the brackets in a string are balanced.', options: [], answer: 'def balanced(s):\n    stack, pairs = [], {")": "(", "]": "[", "}": "{"}\n    for c in s:\n        if c in "([{": stack.append(c)\n        elif c in pairs and (not stack or stack.pop() != pairs[c]): return False\n    return not stack', language: 'Python', starter: 'def balanced(s):\n    pass\n', marks: 10, level: 'Hard', tags: ['python'] }),
    q('q9', 'f-arjun', 10, { type: 'tf', subject: 'Operating Systems', topic: 'Deadlocks', text: 'A deadlock can occur without circular wait.', options: ['True', 'False'], answer: 1, marks: 1, level: 'Easy', access: 'department' }),
    q('q10', 'f-nisha', 18, { type: 'short', subject: 'Database Systems', topic: 'Normalisation', text: 'State the condition a relation must meet to be in third normal form.', options: [], answer: 'No non-key attribute depends transitively on a key.', marks: 4, access: 'institution' }),
  )
  data.collections = [
    { ...base('cl1', me, 6, { kind: 'bundle', title: 'Trees revision kit', description: 'Handout, diagram, simulation and two questions for Unit 3.', subject: 'Data Structures', topic: 'Trees' }), items: [{ t: 'r', id: 'cb1' }, { t: 'r', id: 'cb2' }, { t: 'r', id: 'cb5' }, { t: 'q', id: 'q1' }, { t: 'q', id: 'q6' }] },
    { ...base('cl2', 'f-arjun', 11, { kind: 'collection', title: 'Deadlocks in one lecture', description: 'Summary sheet and a quick check.', subject: 'Operating Systems', topic: 'Deadlocks', access: 'department' }), items: [{ t: 'r', id: 'cb9' }, { t: 'q', id: 'q9' }] },
  ]
}
