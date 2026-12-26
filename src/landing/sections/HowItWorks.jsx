import { AnimatePresence, m } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/ui/Button'
import ProgressSteps from '../../components/ui/ProgressSteps'
import SectionHeading from './SectionHeading'

const steps = [
  {
    title: 'Set up',
    heading: 'Map your institution',
    body: 'Create your campuses, regions or departments, then decide who oversees each one. Every head sees their own unit and what sits under it.',
    list: [['Institution', 'Name and primary administrator'], ['Branches', 'Campuses, regions or departments'], ['Heads', 'Access limited to their branch']],
  },
  {
    title: 'Invite',
    heading: 'Bring your people in',
    body: 'Teachers and students register and confirm their identity by one-time code. Teachers are verified before they can publish or teach.',
    list: [['Teachers', 'Register, then get verified'], ['Students', 'Register and choose interests'], ['Administrators', 'Multi-factor sign-in']],
  },
  {
    title: 'Publish',
    heading: 'Publish courses with a review step',
    body: 'Teachers build modules and lessons, add materials and assessments, and submit. A course goes live only after an administrator approves it.',
    list: [['Draft', 'The teacher builds'], ['Pending review', 'An administrator checks'], ['Published', 'Students can enrol']],
  },
  {
    title: 'Run',
    heading: 'Teach, assess and follow progress',
    body: 'Classes run, quizzes mark themselves and progress updates as lessons are completed. Certificates are issued when the criteria are met.',
    list: [['Every day', 'Live classes and lessons'], ['Every unit', 'Quizzes and assignments'], ['Every term', 'Reports and certificates']],
  },
]

export default function HowItWorks() {
  const [current, setCurrent] = useState(0)
  const step = steps[current]

  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 lg:py-28">
      <SectionHeading title="From sign-up to first class in four steps." />
      <div className="mt-12">
        <ProgressSteps steps={steps} current={current} onSelect={setCurrent} />
      </div>

      <div className="mt-8 rounded-[20px] bg-primary/5 p-6 sm:p-10">
        <AnimatePresence mode="wait" initial={false}>
          <m.div key={current} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="grid gap-10 lg:min-h-64 lg:grid-cols-2 lg:gap-16">
            <div>
              <h3 className="font-display text-3xl font-normal">{step.heading}</h3>
              <p className="mt-4 max-w-md leading-relaxed text-ink/70">{step.body}</p>
            </div>
            <ul>
              {step.list.map(([label, text]) => (
                <li key={label} className="grid gap-1 border-t border-primary/15 py-4 sm:grid-cols-[10rem_1fr] sm:items-baseline">
                  <span className="font-display text-xl font-normal text-primary">{label}</span>
                  <span className="text-ink/70">{text}</span>
                </li>
              ))}
            </ul>
          </m.div>
        </AnimatePresence>
        <div className="mt-6 flex justify-between gap-3">
          <Button variant="secondary" size="sm" disabled={current === 0} onClick={() => setCurrent(current - 1)}>
            <ArrowLeft size={16} aria-hidden /> Previous
          </Button>
          {current < steps.length - 1 ? (
            <Button size="sm" onClick={() => setCurrent(current + 1)}>
              Next: {steps[current + 1].title.toLowerCase()} <ArrowRight size={16} aria-hidden />
            </Button>
          ) : (
            <Button size="sm" href="#demo">Request a demo</Button>
          )}
        </div>
      </div>
    </section>
  )
}
