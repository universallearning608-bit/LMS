import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { ring } from '../components/portal/ui'

export default function Modal({ title, onClose, children, wide = false }) {
  const box = useRef(null)
  useEffect(() => {
    const before = document.activeElement
    box.current.showModal()
    return () => before?.focus()
  }, [])
  return (
    <dialog ref={box} onCancel={(e) => { e.preventDefault(); onClose() }} aria-label={title} className={`m-auto max-h-[92svh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-3xl bg-white p-5 text-night backdrop:bg-night/45 sm:p-6 ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <div className="flex items-start justify-between gap-4">
        <h2 className="min-w-0 font-display text-xl font-semibold tracking-tight break-words">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className={`-mt-1 grid size-10 shrink-0 place-items-center rounded-full hover:bg-night/6 ${ring}`}><X size={19} aria-hidden /></button>
      </div>
      <div className="mt-3">{children}</div>
    </dialog>
  )
}
