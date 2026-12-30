/* Made-up assignments and submissions, so every state can be seen. */
import { normalise, sampleFile } from './model'

const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }
const answers = (title, who) => `${title}\nSubmitted by ${who}\n\n1. Approach\nThe problem is broken into small steps and each step is checked on its own.\n\n2. Working\nThe balance factor is recalculated on the way back up after every insert.\n\n3. Result\nAll the sample cases pass. Deletion of the root needs one more test.`

const rich = {
  a1: {
    kind: 'Programming/Coding', topics: 'AVL trees, rotations, balance factor', mode: 'both', formats: ['code', 'pdf', 'zip'], attempts: 3, resubmit: true, plagiarism: true,
    objectives: 'Implement a self-balancing binary search tree.\nExplain when each rotation is used.',
    instructions: '<h3>What to do</h3><ol><li>Write <b>insert</b> with all four rotations.</li><li>Write <b>delete</b> and rebalance the tree.</li><li>Test with sorted and random input.</li></ol><h3>Balance factor</h3><p><span data-tex="bf = h_{left} - h_{right}"></span> must stay between −1 and 1.</p><table><tbody><tr><th>Case</th><th>Fix</th></tr><tr><td>Left-left</td><td>Right rotation</td></tr><tr><td>Left-right</td><td>Left, then right</td></tr></tbody></table>',
    links: [{ id: 'l1', title: 'AVL tree, background reading', url: 'https://en.wikipedia.org/wiki/AVL_tree' }],
  },
}

export function addAssignments(data) {
  for (const cls of data.classes) {
    for (const a of cls.assignments) {
      Object.assign(a, rich[a.id] ?? {})
      normalise(a, cls)
      for (const [sid, w] of Object.entries(a.work)) {
        const s = cls.students.find((x) => x.id === sid)
        if (!w.files?.length || typeof w.files[0] === 'string') w.files = s ? [sampleFile(`${s.register}_answers.pdf`, answers(a.title, s.name))] : []
        w.text ??= a.mode === 'files' ? '' : 'Insert and delete are complete. The report explains each rotation.'
        w.attempt ??= 1
        w.annotations ??= {}
        if (a.plagiarism) w.similarity ??= 4 + (sid.charCodeAt(sid.length - 1) % 9) * 2
        if (w.released && w.files[0]) w.annotations[w.files[0].fileId] ??= [{ id: 'n1', x: 62, y: 46, text: 'Good explanation. Show the heights as well.' }]
      }
    }
    if (cls.id !== 'dsa-a') continue
    cls.assignments.find((a) => a.id === 'a1')?.refs.push(sampleFile('AVL problem statement.pdf', 'AVL tree implementation\n\nImplement insert and delete with rotations.\nSubmit your source file and a short report.'))
    const work = (title, list, more) => Object.fromEntries(list.flatMap((sid, i) => {
      const s = cls.students.find((x) => x.id === sid)
      return s ? [[sid, { at: `${day(-6 - i)}T17:${20 + i}`, files: [sampleFile(`${s.register}_${more.slug}.pdf`, answers(title, s.name))], text: '', marks: null, feedback: '', attempt: 1, annotations: {} }]] : []
    }))
    const add = (a) => { if (!cls.assignments.some((x) => x.id === a.id)) cls.assignments.push(normalise({ ...a, published: true, publishAt: a.publishAt ?? '', rubric: a.rubric ?? [] }, cls)) }
    const graded = work('Stack applications report', ['s1', 's2', 's3', 's4', 's5'], { slug: 'report' })
    Object.values(graded).forEach((w, i) => {
      Object.assign(w, { marks: [13, 14, 11, 12, 9][i], feedback: 'Clear structure. Cite the source for your second example.', released: true })
      w.annotations[w.files[0].fileId] = [{ id: 'n1', x: 55, y: 40, text: 'Explain why a stack suits this case.' }]
    })
    add({ id: 'as-report', title: 'Stack applications report', kind: 'Written work', topics: 'Stacks, expression evaluation', max: 15, due: `${day(-5)}T23:59`, brief: 'Describe two real uses of a stack, with a worked example of each.', objectives: 'Relate a data structure to the problems it solves.', instructions: '<p>Write up to <b>two pages</b>. Use one worked example for each application.</p>', work: graded })
    add({ id: 'as-case', title: 'Case study: indexing a library catalogue', kind: 'Case Study', topics: 'Binary search trees, hashing', max: 25, due: `${day(9)}T17:00`, mode: 'both', allowLate: true, attempts: 2, group: true, groupSize: 3, resubmit: true, formats: ['pdf', 'word', 'slides', 'sheet'], brief: 'Recommend a structure for searching a catalogue of one lakh books, and justify it.', objectives: 'Compare search structures on real requirements.\nPresent a recommendation as a team.', instructions: '<h3>Your group should</h3><ul><li>List the queries the catalogue must answer.</li><li>Compare a balanced tree with a hash table.</li><li>Recommend one, with costs.</li></ul>', refs: [sampleFile('Catalogue sample data.csv', 'isbn,title,author,year\n9780000000001,Data Structures,Rao,2021\n9780000000002,Operating Systems,Iyer,2019')], rubric: [{ id: 'r1', name: 'Analysis', max: 10 }, { id: 'r2', name: 'Recommendation', max: 10 }, { id: 'r3', name: 'Presentation', max: 5 }], work: {} })
    add({ id: 'as-lab', title: 'Lab record: linked list operations', kind: 'Practical/Lab work', topics: 'Singly and doubly linked lists', max: 10, due: `${day(-1)}T23:59`, allowLate: true, formats: ['pdf', 'image'], brief: 'Upload your lab record with code and output screenshots.', instructions: '<p>One PDF, or clear photos of each page.</p>', work: {} })
  }
}
