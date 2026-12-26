export default function SectionHeading({ title, children, className = '' }) {
  return (
    <div className={`grid items-end gap-5 lg:grid-cols-[1.3fr_1fr] lg:gap-16 ${className}`}>
      <h2 className="max-w-[16ch] font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.1] font-normal tracking-[-0.01em]">{title}</h2>
      {children && <p className="max-w-md text-base leading-relaxed text-ink/65 sm:text-lg lg:pb-1">{children}</p>}
    </div>
  )
}
