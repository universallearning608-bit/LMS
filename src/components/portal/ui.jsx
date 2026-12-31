import { X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export const ring = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-night'

/* soft tints of the brand colours; course cards keep their tone everywhere */
export const tones = {
  mint: 'bg-[color-mix(in_srgb,var(--color-mint)_30%,white)]',
  sky: 'bg-[color-mix(in_srgb,var(--color-rotation-3)_22%,white)]',
  butter: 'bg-[color-mix(in_srgb,var(--color-rotation-1)_28%,white)]',
  lilac: 'bg-[color-mix(in_srgb,var(--color-rotation-4)_18%,white)]',
}

export function Card({ className = '', ...props }) {
  return <section className={`rounded-3xl border border-night/6 bg-white p-5 ${className}`} {...props} />
}

export function Heading({ children, href, link = 'See all' }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">{children}</h2>
      {href && <a href={href} className={`text-sm text-night/55 hover:text-night ${ring}`}>{link}</a>}
    </div>
  )
}

export function Button({ variant = 'dark', className = '', ...props }) {
  const look = {
    dark: 'bg-night text-ink hover:bg-night/85',
    mint: 'bg-mint text-night hover:bg-aqua',
    light: 'border border-night/12 bg-white text-night hover:border-night/35',
  }[variant]
  return <button type="button" className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-35 ${look} ${ring} ${className}`} {...props} />
}

export function Tabs({ options, value, onChange, label, wrap = false }) {
  const group = useRef(null)
  const [pill, setPill] = useState(null)
  /* one dark pill that slides to the chosen tab, re-measured when a label or the screen changes size */
  useLayoutEffect(() => {
    const measure = () => {
      const on = group.current.querySelector('[aria-pressed="true"]')
      setPill(on && on.offsetWidth ? { left: on.offsetLeft, top: on.offsetTop, width: on.offsetWidth } : null)
    }
    measure()
    const watch = new ResizeObserver(measure)
    group.current.querySelectorAll('button').forEach((b) => watch.observe(b))
    return () => watch.disconnect()
  }, [value, options.length])
  return (
    <div ref={group} role="group" aria-label={label} className={`relative flex max-w-full gap-1 border border-night/8 bg-white p-1 ${wrap ? 'flex-wrap rounded-3xl' : 'overflow-x-auto rounded-full'}`}>
      {pill && <span aria-hidden className="absolute top-0 left-0 h-9 rounded-full bg-night transition-[translate,width] duration-300 ease-out motion-reduce:transition-none" style={{ translate: `${pill.left}px ${pill.top}px`, width: pill.width }} />}
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`relative h-9 shrink-0 rounded-full px-4 text-sm text-night/60 transition-colors duration-300 ease-out hover:bg-night/6 hover:text-night aria-pressed:text-ink aria-pressed:hover:bg-transparent motion-reduce:transition-none ${ring} focus-visible:-outline-offset-2`}>
          {text}
        </button>
      ))}
    </div>
  )
}

export function Progress({ value, label, bar = 'bg-night', track = 'bg-night/10' }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className={`h-2 overflow-hidden rounded-full ${track}`}>
      <div className={`h-full rounded-full ${bar}`} style={{ width: `${value}%` }} />
    </div>
  )
}

/* side panel on wide screens, bottom sheet on phones */
export function Drawer({ title, onClose, children, wide = false }) {
  const panel = useRef(null)
  useEffect(() => {
    const before = document.activeElement
    panel.current.showModal()
    return () => before?.focus()
  }, [])
  return (
    <dialog ref={panel} onClose={onClose} onClick={(e) => e.target === panel.current && onClose()} aria-label={title}
      className={`m-0 mt-auto ml-auto max-h-[88svh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white text-night backdrop:bg-night/45 sm:mt-0 sm:h-svh sm:max-h-svh sm:rounded-t-none sm:rounded-l-3xl ${wide ? 'sm:w-[44rem] sm:max-w-[92vw]' : 'sm:w-[27rem]'}`}>
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={`-mt-1 grid size-10 shrink-0 place-items-center rounded-full hover:bg-night/6 ${ring}`}><X size={19} aria-hidden /></button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  )
}
