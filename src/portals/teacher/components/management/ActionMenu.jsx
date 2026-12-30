/* A "more actions" button. The list is fixed to the window, so a scrolling table cannot clip it. */
import { MoreHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ring } from '../../../../components/portal/ui'

export default function ActionMenu({ label, items }) {
  const [at, setAt] = useState(null)
  const box = useRef(null)
  const shown = items.filter(Boolean)
  useEffect(() => {
    if (!at) return
    /* a click inside must reach its option: closing here would remove the list before the option hears it */
    const close = (e) => {
      if (e.type === 'keydown' ? e.key !== 'Escape' : e.type === 'click' && box.current.contains(e.target)) return
      setAt(null)
    }
    const events = ['click', 'keydown', 'scroll', 'resize']
    events.forEach((n) => window.addEventListener(n, close, true))
    return () => events.forEach((n) => window.removeEventListener(n, close, true))
  }, [at])
  const open = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const height = shown.length * 40 + 12
    setAt(at ? null : { right: window.innerWidth - box.right, top: box.bottom + height > window.innerHeight ? Math.max(8, box.top - height) : box.bottom + 4 })
  }
  return (
    <span ref={box} className="contents">
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={Boolean(at)} title="Actions" onClick={open} className={`grid size-9 place-items-center rounded-full border border-night/10 hover:border-night/35 ${ring}`}><MoreHorizontal size={17} aria-hidden /></button>
      {at && (
        <ul role="menu" style={at} className="fixed z-40 min-w-48 rounded-2xl border border-night/10 bg-white p-1.5 shadow-lg">
          {shown.map(([text, act]) => <li key={text} role="none"><button type="button" role="menuitem" onClick={() => { setAt(null); act() }} className={`block h-10 w-full rounded-xl px-3 text-left text-sm font-medium whitespace-nowrap hover:bg-night/6 ${ring}`}>{text}</button></li>)}
        </ul>
      )}
    </span>
  )
}
