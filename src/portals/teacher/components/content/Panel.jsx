/* A section that opens in the page itself, where a side panel would have been. */
import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Card, ring } from '../../../../components/portal/ui'

export default function Panel({ title, onClose, children }) {
  const box = useRef(null)
  useEffect(() => { box.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [])
  return (
    <div ref={box} className="scroll-mt-24">
      <Card className="mb-3 !border-night/20" aria-label={title}>
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-lg font-semibold tracking-tight">{title}</h3>
          {onClose && <button type="button" onClick={onClose} aria-label="Close" className={`-mt-1 grid size-9 shrink-0 place-items-center rounded-full hover:bg-night/6 ${ring}`}><X size={18} aria-hidden /></button>}
        </div>
        <div className="mt-3">{children}</div>
      </Card>
    </div>
  )
}
