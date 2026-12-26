import { BookOpen, Cog, FlaskConical, GraduationCap, Landmark, Stethoscope, TrendingUp } from 'lucide-react'

/* SAMPLE NAMES ONLY. Replace with real institutions, and their own logos, once they have agreed to be listed. */
const colleges = [
  ['Northfield', 'Institute of Technology', Cog],
  ['Lakeview', 'College of Engineering', GraduationCap],
  ['Meridian', 'University', Landmark],
  ['Eastgate', 'Business School', TrendingUp],
  ['Cedar Hill', 'Arts and Science College', BookOpen],
  ['Riverside', 'Medical College', Stethoscope],
  ['Summit', 'Polytechnic', FlaskConical],
]

/** Endless, constant-speed row with faded edges. The list is doubled so the loop has no seam. */
export default function TrustedBy() {
  return (
    <div className="flex h-full items-center overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_14%,black_86%,transparent)]">
      <div className="flex w-max animate-marquee motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} aria-label={copy === 0 ? 'Institutions (sample names)' : undefined} className="flex shrink-0 items-center gap-12 pr-12">
            {colleges.map(([name, type, Icon]) => (
              <li key={name} className="flex items-center gap-2.5 whitespace-nowrap text-night/75">
                {/* a simple seal in place of a crest */}
                <span className="grid size-10 place-items-center rounded-full border border-night/25 p-[3px]">
                  <span className="grid size-full place-items-center rounded-full bg-night/85 text-ink">
                    <Icon size={15} strokeWidth={2} aria-hidden />
                  </span>
                </span>
                <span className="text-left">
                  <span className="block font-display text-lg leading-tight font-bold tracking-tight">{name}</span>
                  <span className="block text-[11px] leading-tight text-night/55">{type}</span>
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
