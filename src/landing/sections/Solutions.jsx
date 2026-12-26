import { AnimatePresence, m } from 'framer-motion'
import { useState } from 'react'
import Button from '../../components/ui/Button'
import FilterPill from '../../components/ui/FilterPill'
import SectionHeading from './SectionHeading'

const solutions = {
  Schools: {
    tone: 'bg-rotation-2',
    heading: 'Keep families in the loop without giving them another password.',
    points: [['Parent reports', 'Progress, attendance and teacher comments sent by SMS, email or WhatsApp.'], ['Class timetables', 'Live classes and deadlines in one schedule.'], ['Branch oversight', 'A head teacher sees their own school’s staff and status.']],
  },
  Colleges: {
    tone: 'bg-rotation-3',
    heading: 'Run many courses and faculty without losing the thread.',
    points: [['Course approval', 'Nothing is published until an administrator signs off.'], ['Continuous assessment', 'Quizzes and assignments with attempt limits and late flags.'], ['Certificates', 'Issued automatically, once, with a unique number.']],
  },
  Universities: {
    tone: 'bg-rotation-4',
    heading: 'Delegate to departments while keeping one view of the whole.',
    points: [['Regional hierarchy', 'Regions, campuses and departments with scoped staff.'], ['Accountability', 'A permanent audit log of administrative actions.'], ['Reporting', 'Enrolment, revenue and activity trends in one portal.']],
  },
}

export default function Solutions() {
  const [kind, setKind] = useState('Schools')
  const item = solutions[kind]

  return (
    <section id="solutions" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 lg:py-28">
      <SectionHeading title="A school is not a university. Set it up like one or the other." />
      <div role="group" aria-label="Institution type" className="mt-10 flex flex-wrap gap-2">
        {Object.keys(solutions).map((name) => (
          <FilterPill key={name} active={name === kind} onClick={() => setKind(name)}>{name}</FilterPill>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <m.div key={kind} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
          className={`mt-6 grid gap-10 rounded-[20px] p-6 text-night sm:p-10 lg:min-h-96 lg:grid-cols-2 lg:gap-16 lg:p-14 ${item.tone}`}>
          <div className="flex flex-col items-start justify-between gap-8">
            <h3 className="max-w-[18ch] font-display text-3xl leading-[1.08] font-normal sm:text-[2.75rem]">{item.heading}</h3>
            <Button href="#demo" variant="night">Request a demo</Button>
          </div>
          <dl className="self-center">
            {item.points.map(([term, detail]) => (
              <div key={term} className="border-t border-night/25 py-5">
                <dt className="font-display text-xl font-normal">{term}</dt>
                <dd className="mt-1 leading-relaxed">{detail}</dd>
              </div>
            ))}
          </dl>
        </m.div>
      </AnimatePresence>
    </section>
  )
}
