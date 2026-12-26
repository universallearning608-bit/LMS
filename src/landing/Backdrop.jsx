/** Deep green wash with a fine grid. Pure CSS, so there is no image to download. */
const wash = {
  backgroundImage: [
    'radial-gradient(60% 42% at 50% 100%, color-mix(in srgb, var(--color-mint) 30%, transparent), transparent 100%)',
    'radial-gradient(90% 60% at 50% 112%, var(--color-mint-deep), transparent 75%)',
    'linear-gradient(180deg, var(--color-bg) 0%, var(--color-night) 45%, color-mix(in srgb, var(--color-mint-deep) 34%, var(--color-night)) 100%)',
  ].join(','),
}

const grid = {
  backgroundImage:
    'linear-gradient(color-mix(in srgb, var(--color-mint) 11%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-mint) 11%, transparent) 1px, transparent 1px)',
  backgroundSize: '72px 72px',
  backgroundPosition: 'center bottom',
  maskImage: 'radial-gradient(75% 70% at 50% 85%, black, transparent)',
}

export default function Backdrop() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="absolute inset-0" style={wash} />
      <div className="absolute inset-0" style={grid} />
    </div>
  )
}
