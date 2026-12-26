/** Soft vertical columns of mint light. Pure CSS, so there is no image to download. */
const columns = {
  backgroundImage: [
    'repeating-linear-gradient(90deg, transparent 0, color-mix(in srgb, var(--color-mint) 14%, transparent) 46px, transparent 92px)',
    'repeating-linear-gradient(90deg, transparent 0, color-mix(in srgb, var(--color-mint-deep) 20%, transparent) 97px, transparent 214px)',
  ].join(','),
  maskImage: 'linear-gradient(180deg, transparent 4%, black 70%, transparent)',
}

export default function Beams({ className = '' }) {
  return <div aria-hidden className={`pointer-events-none absolute inset-x-0 ${className}`} style={columns} />
}
