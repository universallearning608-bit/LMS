import { Check } from 'lucide-react'

export default function ProgressSteps({ steps, current, onSelect }) {
  return (
    <ol className="grid grid-cols-4 gap-2 sm:gap-4">
      {steps.map((step, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={step.title}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={active ? 'step' : undefined}
              className="group w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <span className="block h-1 overflow-hidden rounded-full bg-primary/12">
                <span className={`block h-full origin-left bg-primary transition-transform duration-500 ease-out ${i <= current ? 'scale-x-100' : 'scale-x-0'}`} />
              </span>
              <span className="mt-4 flex items-center gap-3">
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-full border text-sm font-semibold ${
                    active ? 'border-primary bg-primary text-bg' : 'border-primary/30 text-primary'
                  }`}
                >
                  {done ? <Check size={16} aria-hidden /> : i + 1}
                </span>
                <span className={`font-display text-lg leading-tight font-normal max-md:sr-only ${active ? '' : 'text-ink/60 group-hover:text-ink'}`}>
                  {step.title}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
