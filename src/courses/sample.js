/* Made-up courses, instructors, institutions and learners for the demo. */
import { newQuestion } from '../assessments/model'
import { defaultCollege, colleges } from '../auth/colleges'
import { blankContent, blankLesson, newAssessment } from './model'

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString()
const L = (id, type, title, duration, more) => ({ ...blankLesson(type), id, title, duration, ...more })
const video = (id, title, duration, more) => L(id, 'video', title, duration, { sample: true, length: duration * 60, description: `${title}. A recorded walk-through with chapters.`, chapters: [{ at: 0, title: 'What you will learn' }, { at: Math.round(duration * 20), title: 'Worked example' }, { at: Math.round(duration * 44), title: 'Summary' }], transcript: 'We start with the idea, work through one example and close with what to practise.', ...more })
const notes = (id, title, html) => L(id, 'note', title, 8, { html })
const talk = (id, title, prompt) => L(id, 'discussion', title, 10, { kind: 'discussion', prompt })
const code = (id, title, instructions, starter, tests) => L(id, 'activity', title, 20, { kind: 'coding', instructions, starter, tests: tests.map(([call, expect], i) => ({ id: `${id}-${i}`, call, expect })) })
const q = (id, text, options, answer, marks = 2) => ({ ...newQuestion('mcq'), id, text, options, answer, marks })
const quiz = (id, title, moduleId, questions) => ({ ...newAssessment('quiz', moduleId), id, title, questions })
const sheet = (name, sample) => ({ fileId: `sample-${name}`, name, size: sample.length + 900, sample })

function content(instructor, more, settings) {
  const base = blankContent(instructor)
  return { ...base, ...more, settings: { ...base.settings, ...settings } }
}
const course = (id, ownerId, institutionId, status, body, more = {}) => {
  const listed = status === 'published'
  return { id, ownerId, institutionId, status, listed, content: body, live: listed ? structuredClone(body) : null, version: listed ? 1 : 0, versions: listed ? [{ n: 1, at: ago(30), content: structuredClone(body) }] : [], announcements: [], updatedAt: ago(2), ...more }
}
const learner = (courseId, studentId, name, institution, progress, more = {}) => ({
  id: `${courseId}-${studentId}`, courseId, studentId, name, institution, status: 'active', at: ago(12),
  progress: Object.fromEntries(progress.map((id) => [id, { opened: true, done: true, at: ago(3) }])), attempts: {}, bookmarks: [], last: progress.at(-1) ?? '', ...more,
})

export function seedCourses() {
  const home = colleges[defaultCollege].name
  const meera = { name: 'Dr. Meera Iyer', headline: 'Associate Professor, Computer Science', institution: home, credentials: 'PhD in Computer Science. Teaches programming and data structures.', bio: 'Teaches by building small programs in class and explaining each decision.' }
  const kavya = { name: 'Dr. Kavya Raman', headline: 'Professor of Data Science', institution: 'Northfield Institute of Technology', credentials: 'PhD in Machine Learning. Research in model evaluation.', bio: 'Likes plain explanations, honest baselines and small datasets you can inspect.' }
  const daniel = { name: 'Daniel Thomas', headline: 'Design lecturer', institution: 'Lakeview University', credentials: 'M.Des in Interaction Design. Ten years designing learning products.', bio: 'Runs critique sessions where every screen has to earn its place.' }
  const farah = { name: 'Prof. Farah Khan', headline: 'School of Management', institution: 'Riverside College of Commerce', credentials: 'MBA and chartered accountant.', bio: 'Teaches money decisions with everyday cases.' }

  const python = content(meera, {
    title: 'Python for Problem Solving', subtitle: 'Think in steps, then write the code', category: 'Computer Science', subcategory: 'Programming',
    description: 'A practical first course in programming. You break problems into steps, write small functions, test them and finish with a project of your own.',
    objectives: ['Write and test small functions', 'Choose between lists and dictionaries', 'Debug by reading error messages'], skills: ['Python', 'Debugging', 'Problem solving'],
    prerequisites: 'No programming experience needed.', audience: 'First-year students and anyone starting to code.',
    modules: [
      { id: 'py-m1', title: 'Getting started', summary: 'Values, variables and your first functions.', items: [
        video('py-l1', 'How a program runs', 12, { preview: true }),
        notes('py-l2', 'Variables and types', '<h2>Names for values</h2><p>A <b>variable</b> is a name that points to a value. The value has a type: number, text, list and so on.</p><pre>total = 0\nfor price in [20, 35, 15]:\n    total = total + price</pre><ul><li>Choose names that say what the value means.</li><li>Print values while you are learning.</li></ul>'),
        code('py-l3', 'Practise: add two numbers', 'The exercises here run JavaScript in your browser. Return the sum of a and b.', 'function add(a, b) {\n  // write your code here\n}\n', [['add(2, 3)', '5'], ['add(-1, 1)', '0']]),
      ] },
      { id: 'py-m2', title: 'Lists and loops', summary: 'Repeating work without repeating code.', items: [
        video('py-l4', 'Looping over a list', 15),
        L('py-l5', 'resource', 'Official tutorial: data structures', 10, { kind: 'link', url: 'https://docs.python.org/3/tutorial/datastructures.html', about: 'Read the section on lists.', downloads: [sheet('Loop practice sheet.txt', '1. Sum a list.\n2. Find the largest value.\n3. Count the even numbers.')] }),
        talk('py-l6', 'Where do you repeat yourself?', 'Name one task in your week that a loop could do for you.'),
      ] },
    ],
    assessments: [
      quiz('py-a1', 'Check: the basics', 'py-m1', [q('py-q1', 'Which of these is a text value?', ['42', '"42"', '4.2', 'True'], 1), q('py-q2', 'What does a variable do?', ['Stores a name for a value', 'Draws a window', 'Deletes a file', 'Starts the computer'], 0)]),
      { ...newAssessment('project', ''), id: 'py-a2', title: 'Final project: a marks calculator', instructions: 'Build a program that reads marks for five subjects and prints the total, average and grade. Describe how you tested it.', pass: 50, marks: 20 },
    ],
  }, {})

  const ml = content(kavya, {
    title: 'Machine Learning Foundations', subtitle: 'From a baseline to a model you can defend', category: 'Data and AI', subcategory: 'Machine learning', level: 'Intermediate',
    description: 'Learn how models are trained and judged. Each module pairs a short lecture with a quiz, so you know what holds up before you move on.',
    objectives: ['Split data without leaking answers', 'Read precision and recall', 'Compare a model with a simple baseline'], skills: ['Model evaluation', 'Regression', 'Classification'],
    prerequisites: 'Comfortable with basic programming and school algebra.', audience: 'Second and third year students.',
    modules: [
      { id: 'ml-m1', title: 'Framing a problem', summary: 'What you predict and how you know it worked.', items: [
        video('ml-l1', 'What a model learns', 14, { preview: true }),
        notes('ml-l2', 'Training, validation and test', '<h2>Three sets, three jobs</h2><p>Fit on the <b>training</b> set, choose on the <b>validation</b> set and report once on the <b>test</b> set.</p><blockquote>If you tune on the test set, it stops being a test.</blockquote>'),
        talk('ml-l3', 'Your baseline', 'Pick a prediction problem. What is the simplest rule a model has to beat?'),
      ] },
      { id: 'ml-m2', title: 'Judging results', summary: 'Beyond accuracy.', items: [video('ml-l4', 'Precision and recall', 18), notes('ml-l5', 'Reading a confusion matrix', '<p>Rows are what was true, columns are what was predicted. Read the off-diagonal cells first: they are the mistakes.</p>')] },
    ],
    assessments: [
      quiz('ml-a1', 'Quiz: data splits', 'ml-m1', [q('ml-q1', 'Which set should be used only once, at the end?', ['Training', 'Validation', 'Test', 'All of them'], 2), q('ml-q2', 'A baseline is', ['the largest model', 'a simple rule to beat', 'the raw data', 'a chart'], 1)]),
      quiz('ml-a2', 'Final assessment', '', [q('ml-q3', 'Recall measures', ['how many real positives were found', 'how fast training was', 'how many features there are', 'the size of the test set'], 0, 4), { ...newQuestion('short'), id: 'ml-q4', text: 'When is accuracy misleading? Answer in two sentences.', marks: 6 }]),
    ],
  }, {})

  const design = content(daniel, {
    title: 'Interface Design Basics', subtitle: 'Layout, hierarchy and honest feedback', category: 'Design', subcategory: 'UI and UX',
    description: 'Design screens people understand at a glance. Practise layout and type, then put your work through a short critique.',
    objectives: ['Build a clear visual hierarchy', 'Write labels people understand'], skills: ['Layout', 'Typography', 'Critique'], audience: 'Anyone who makes screens.',
    modules: [{ id: 'ui-m1', title: 'Seeing hierarchy', summary: '', items: [video('ui-l1', 'What the eye reads first', 9, { preview: true }), notes('ui-l2', 'Spacing and grouping', '<p>Things that belong together sit close together. Space does the work a border would.</p>')] }],
    assessments: [{ ...newAssessment('project', 'ui-m1'), id: 'ui-a1', title: 'Redesign one screen', instructions: 'Choose a screen you use daily, redesign it and explain three decisions.' }],
  }, { enrolment: 'approval' })

  const money = content(farah, {
    title: 'Personal Finance for Students', subtitle: 'Budget, borrow and save with your eyes open', category: 'Business', subcategory: 'Finance',
    description: 'Plan a monthly budget, understand interest and spot costly offers before you accept them. Worked examples throughout.',
    objectives: ['Draw up a monthly budget', 'Compare the true cost of two loans'], skills: ['Budgeting', 'Interest'], audience: 'Any student.',
    modules: [{ id: 'fn-m1', title: 'Where money goes', summary: '', items: [video('fn-l1', 'A budget that survives a month', 11, { preview: true }), notes('fn-l2', 'Simple and compound interest', '<p>Simple interest grows on the amount borrowed. Compound interest also grows on earlier interest.</p>')] }],
  }, { price: 'paid', amount: '499', accessDays: 180 })

  const sql = content(meera, {
    title: 'Database Design in Practice', subtitle: '', category: 'Computer Science', subcategory: 'Databases', description: 'Model real data, normalise it and query it.',
    modules: [{ id: 'db-m1', title: 'Entities and relationships', summary: '', items: [notes('db-l1', 'Tables are promises', '<p>Each table should be about one thing.</p>')] }],
  }, {})

  const speak = content(meera, {
    title: 'Technical Interview Communication', subtitle: 'Explain your thinking while you solve', category: 'Personal development', subcategory: 'Career skills',
    description: 'Practise talking through a problem, asking good questions and admitting what you do not know without losing the thread.',
    objectives: ['Narrate a solution clearly'], modules: [{ id: 'iv-m1', title: 'Think aloud', summary: '', items: [video('iv-l1', 'Ask before you solve', 8, { preview: true })] }],
  }, {})

  const attempt = (status, score, more) => ({ id: `t-${score}-${status}`, at: ago(2), status, score, answers: {}, marks: {}, feedback: '', ...more })
  return {
    courses: [
      course('python-ps', 'f-meera', defaultCollege, 'published', python, { announcements: [{ id: 'an1', title: 'Project submissions are open', text: 'Submit when your calculator handles wrong input too.', at: ago(4) }] }),
      course('ml-found', 'f-kavya', 'northfield', 'published', ml, { announcements: [{ id: 'an2', title: 'Welcome', text: 'Take the module quiz before moving on.', at: ago(10) }] }),
      course('ui-basics', 'f-daniel', 'lakeview', 'published', design),
      course('money', 'f-farah', 'riverside', 'published', money),
      course('interview', 'f-meera', defaultCollege, 'review', speak),
      course('db-design', 'f-meera', defaultCollege, 'draft', sql),
    ],
    enrolments: [
      learner('ml-found', 'SC2024CS014', 'Aarav Sharma', home, ['ml-l1', 'ml-l2'], { last: 'ml-l3' }),
      learner('python-ps', 'NF-118', 'Ishita Bose', 'Northfield Institute of Technology', ['py-l1', 'py-l2', 'py-l3', 'py-l4', 'py-l5', 'py-l6'], { attempts: { 'py-a1': [attempt('graded', 4)], 'py-a2': [attempt('pending', 0, { text: 'I built the calculator with a loop over five inputs and tested it with 0, 100 and a blank entry.' })] } }),
      learner('python-ps', 'LV-042', 'Kabir Sethi', 'Lakeview University', ['py-l1', 'py-l2'], { attempts: { 'py-a1': [attempt('graded', 2)] } }),
      learner('python-ps', 'RS-311', 'Ananya Menon', 'Riverside College of Commerce', ['py-l1']),
    ],
    threads: [
      { id: 'th1', courseId: 'python-ps', lessonId: 'py-l2', studentId: 'LV-042', name: 'Kabir Sethi', text: 'Why did my total come out as text joined together?', at: ago(1), replies: [], resolved: false },
      { id: 'th2', courseId: 'ml-found', lessonId: 'ml-l2', studentId: 'NF-201', name: 'Rahul Das', text: 'Can the validation set be reused?', at: ago(5), replies: [{ id: 'r1', name: 'Dr. Kavya Raman', text: 'Yes, for choosing between models. Keep the test set aside.', at: ago(4), staff: true }], resolved: true },
    ],
  }
}
