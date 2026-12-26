import LiveGrid from '../LiveGrid'
import DemoForm from './DemoForm'

export default function DemoCta() {
  return (
    <section id="demo" className="scroll-mt-20 p-2 sm:p-3">
      <div className="relative overflow-hidden rounded-[24px] border border-ink/10">
        <LiveGrid className="[mask-image:linear-gradient(180deg,rgb(0_0_0/0.3),black)]" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-24">
          <div>
            <h2 className="max-w-[12ch] font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.1] font-normal tracking-[-0.01em]">
              See your campus on it.
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink/85">
              Tell us a little about your institution. The demo walks through one course from setup to certificate, using a structure like yours.
            </p>
          </div>
          <div className="self-start rounded-[20px] border border-ink/10 bg-bg/95 p-6 sm:p-8">
            <DemoForm />
          </div>
        </div>
      </div>
    </section>
  )
}
