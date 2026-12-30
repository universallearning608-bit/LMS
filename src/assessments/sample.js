/* Sample assessments in every state, and the fields older exams did not have. */
import { marksOf, newQuestion, stamp } from './model'

const at = (days, hour = 10, minute = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, minute, 0, 0); return stamp(d) }
const q = (id, type, text, extra) => ({ ...newQuestion(type), id, text, ...extra })
const mcq = (id, text, options, answer, explanation) => q(id, 'mcq', text, { options, answer, explanation })

export function addAssessments(data) {
  for (const c of data.classes) {
    for (const e of c.exams) {
      e.instructions ??= ''
      e.instant ??= false
      e.results ??= e.published && (e.end || e.start) < stamp()
      e.total ??= marksOf(e.questions)
    }
  }
  const cls = data.classes.find((c) => c.id === 'dsa-a')
  if (!cls) return
  const students = cls.students.filter((s) => s.status === 'active')

  const quiz = [
    mcq('sq1', 'Which structure removes the most recently added item first?', ['Queue', 'Stack', 'Heap', 'Graph'], 1, 'A stack is last in, first out.'),
    mcq('sq2', 'What is the cost of push on an array-backed stack, on average?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 0, 'Occasional resizing averages out to constant time.'),
    mcq('sq3', 'Which structure suits a print job line?', ['Stack', 'Queue', 'Binary tree', 'Set'], 1, 'Jobs are served in the order they arrive.'),
    mcq('sq4', 'A circular queue mainly helps to', ['sort items', 'reuse freed slots', 'search faster', 'store pairs'], 1, 'The rear wraps round to the space freed at the front.'),
    mcq('sq5', 'Which traversal uses a queue?', ['Inorder', 'Preorder', 'Level order', 'Postorder'], 2, 'Level order visits nodes breadth first.'),
  ]
  const paper = [
    mcq('sx1', 'What is the worst-case search time in an unbalanced binary search tree?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 2, 'The tree can become a chain.'),
    q('sx2', 'tf', 'An AVL tree keeps the two subtree heights of every node within one of each other.', { answer: 0 }),
    q('sx3', 'blank', 'Inorder traversal of a binary search tree gives the keys in ____ order.', { answer: 'ascending|sorted|increasing' }),
    q('sx4', 'short', 'State two differences between an array and a linked list.', { answer: 'Arrays are contiguous with constant-time indexing; lists use links and insert cheaply.' }),
    q('sx5', 'long', 'Explain a left-right rotation in an AVL tree with an example.', { answer: 'Rotate left on the child, then right on the node.' }),
  ]
  const make = (id, kind, title, questions, more) => ({
    id, kind, title, questions, total: marksOf(questions), instructions: 'Read every question carefully. Your answers are saved as you go.', attempts: 1,
    shuffle: kind === 'Quiz', shuffleOptions: kind === 'Quiz', instant: false, published: true, publishAt: '', results: false, work: {}, ...more,
  })
  const written = students.slice(0, 6).map((s, i) => [s.id, {
    answers: { sx1: i % 3 === 0 ? 1 : 2, sx2: i % 4 === 3 ? 1 : 0, sx3: i % 3 === 2 ? 'random' : 'ascending', sx4: 'An array stores items side by side, while a linked list joins nodes with pointers, so inserting is cheaper.', sx5: 'First rotate the left child to the left, then rotate the node to the right so that the middle key becomes the root.' },
    manual: i < 2 ? { sx4: 3, sx5: 7 } : {}, at: new Date(Date.now() - 86400000).toISOString(),
  }])
  cls.exams.push(
    make('as-quiz', 'Quiz', 'Stacks and queues quiz', quiz, { start: at(-1, 9), end: at(6, 23, 0), duration: 10, attempts: 2, instant: true }),
    make('as-mid', 'Exam', 'Mid-semester examination', structuredClone(paper), { start: at(5, 10), end: at(5, 13), duration: 90 }),
    make('as-unit', 'Exam', 'Unit 2 written test', structuredClone(paper), { start: at(-2, 10), end: at(-1, 17), duration: 45, work: Object.fromEntries(written) }),
  )
}
