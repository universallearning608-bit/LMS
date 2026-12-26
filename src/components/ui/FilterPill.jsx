const tones = {
  light: { on: 'bg-primary text-bg border-primary', off: 'border-primary/30 text-primary hover:border-primary' },
  dark: { on: 'bg-ink text-night border-ink', off: 'border-ink/30 text-ink hover:border-ink/70' },
}

export default function FilterPill({ active, tone = 'light', className = '', ...props }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${tones[tone][active ? 'on' : 'off']} ${className}`}
      {...props}
    />
  )
}
