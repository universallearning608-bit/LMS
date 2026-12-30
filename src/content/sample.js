/* Sample learning content and student activity. All made up. */
const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }
const item = (id, type, title, topic, more) => ({ id, type, title, topic, status: 'published', publishAt: '', requires: '', ...more })

const dsa = {
  m1: {
    unit: 'Unit 1: Linear structures',
    topics: [{ id: 't1', title: 'Arrays' }, { id: 't2', title: 'Linked lists' }],
    items: [
      item('l-note', 'note', 'Arrays and linked lists: study notes', 't1', { html: '<h2>Why two structures</h2><p>An <b>array</b> keeps elements side by side, so any index is reached directly. A <b>linked list</b> keeps each element in a node that points to the next.</p><h3>Address of an element</h3><p><span data-tex="addr(i) = base + i \\times w"></span> where <span data-tex="w"></span> is the size of one element.</p><table><tbody><tr><th>Operation</th><th>Array</th><th>Linked list</th></tr><tr><td>Read by index</td><td>O(1)</td><td>O(n)</td></tr><tr><td>Insert at front</td><td>O(n)</td><td>O(1)</td></tr><tr><td>Extra memory</td><td>None</td><td>One pointer per node</td></tr></tbody></table><h3>A singly linked list</h3><figure data-diagram="Head -> Node 12\nNode 12 -> Node 25\nNode 25 -> Node 31\nNode 31 -> NULL"></figure>' }),
      item('l-video', 'video', 'Lecture: inserting and deleting in a linked list', 't2', { sample: true, length: 754, url: '', description: 'Pointer changes for insertion and deletion at the head, middle and tail.', transcript: 'Today we look at what changes when a node is added or removed. The order of the pointer updates matters: set the new node’s next first, then move the previous pointer.', chapters: [{ at: 0, title: 'Recap of nodes' }, { at: 135, title: 'Insert at the head' }, { at: 320, title: 'Insert in the middle' }, { at: 545, title: 'Delete a node' }] }),
      item('l-cards', 'activity', 'Flashcards: linear structures', 't2', { kind: 'flashcards', instructions: 'Say the answer before you turn the card.', cards: [{ id: 'c1', front: 'Cost of reading a[i] in an array', back: 'O(1)' }, { id: 'c2', front: 'What does the last node of a singly linked list point to?', back: 'NULL' }, { id: 'c3', front: 'Which list can be walked both ways?', back: 'Doubly linked list' }], pairs: [], tests: [], starter: '', sim: 'search' }),
      item('l-code', 'activity', 'Coding exercise: reverse an array', 't1', { kind: 'coding', instructions: 'Write reverse(list) that returns a new array in the opposite order.', starter: 'function reverse(list) {\n  // write your code here\n}\n', tests: [{ id: 'k1', call: 'reverse([1,2,3])', expect: '[3,2,1]' }, { id: 'k2', call: 'reverse([])', expect: '[]' }], cards: [], pairs: [], sim: 'search' }),
    ],
  },
  m2: {
    unit: 'Unit 2: Trees',
    topics: [{ id: 't3', title: 'Binary search trees' }, { id: 't4', title: 'AVL rotations' }],
    items: [
      item('t-note', 'note', 'Balancing a binary search tree', 't4', { html: '<h2>Height and balance</h2><p>The balance factor of a node is <span data-tex="bf = h_{left} - h_{right}"></span>. An AVL tree keeps it between −1 and 1, so the height stays <span data-tex="O(\\log n)"></span>.</p><figure data-diagram="30 -> 20: left\n30 -> 40: right\n20 -> 10: left"></figure><blockquote>A rotation changes the shape of the tree and keeps the in-order sequence.</blockquote>' }),
      item('t-res', 'resource', 'Research paper: self-balancing trees', 't4', { kind: 'link', url: 'https://en.wikipedia.org/wiki/AVL_tree', about: 'Background reading on AVL trees.' }),
      item('t-match', 'activity', 'Match the rotation to the imbalance', 't4', { kind: 'matching', instructions: 'Choose the rotation that fixes each case.', pairs: [{ id: 'p1', left: 'Left-left', right: 'Single right rotation' }, { id: 'p2', left: 'Right-right', right: 'Single left rotation' }, { id: 'p3', left: 'Left-right', right: 'Left then right' }, { id: 'p4', left: 'Right-left', right: 'Right then left' }], cards: [], tests: [], starter: '', sim: 'search' }),
      item('t-sim', 'activity', 'Simulation: searching a sorted list', 't3', { kind: 'simulation', sim: 'search', instructions: 'Pick a number and step through how the range halves.', cards: [], pairs: [], tests: [], starter: '' }),
      item('t-talk', 'discussion', 'When is a balanced tree worth the extra work?', 't4', { kind: 'discussion', prompt: 'Name an application where you would pay for rotations on every insert, and one where you would not.' }),
      item('t-reflect', 'discussion', 'Reflection: what is still unclear?', 't4', { kind: 'reflection', prompt: 'In two or three lines, write the step in AVL insertion you find hardest.' }),
    ],
  },
}

export function addContent(data) {
  for (const cls of data.classes) {
    for (const m of cls.modules) {
      const extra = cls.id === 'dsa-a' ? dsa[m.id] : null
      m.unit ??= extra?.unit ?? ''
      m.topics ??= extra ? structuredClone(extra.topics) : []
      /* material added before this version keeps its file, link or text */
      m.items = m.items.map((it) => {
        if (it.status) return it
        const base = { topic: '', status: 'published', publishAt: '', requires: '' }
        if (it.type === 'note') return { ...base, ...it, html: it.html ?? `<p>${String(it.text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>` }
        if (it.type === 'video') return { ...base, url: '', description: '', transcript: '', chapters: [], length: 0, ...it }
        return { ...base, about: '', url: '', ...it, type: 'resource', kind: it.type === 'link' ? 'link' : 'file' }
      })
      if (extra) m.items.push(...structuredClone(extra.items.filter((x) => !m.items.some((y) => y.id === x.id))))
    }
    cls.progress ??= {}
    const items = cls.modules.flatMap((m) => m.items).filter((i) => i.status === 'published')
    cls.students.forEach((s, n) => {
      if (cls.progress[s.id]) return
      /* the demo student has started; the others are at different points */
      const share = s.register === 'SC2024CS014' ? 2 : (n * 7 + 3) % (items.length + 1)
      const mine = {}
      items.slice(0, share + 1).forEach((it, i) => {
        const done = i < share
        const at = `${day(-((n + i) % 6) - 1)}T${String(17 + (i % 5)).padStart(2, '0')}:20`
        const r = { opened: true, done, at }
        if (done && it.type === 'discussion') r.response = it.kind === 'reflection' ? 'Deciding which rotation to use after the insert.' : 'A lookup table that is read often and changed rarely is worth balancing.'
        mine[it.id] = r
      })
      cls.progress[s.id] = mine
    })
  }
}
