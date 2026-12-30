import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Button, Drawer } from '../../../components/portal/ui'
import { listen } from '../services/notify'

export default function FeedbackHost() {
  const [{ items, ask }, set] = useState({ items: [], ask: null })
  useEffect(() => listen(set), [])
  return (
    <>
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex flex-col items-center gap-2 px-4 lg:bottom-6 print:hidden">
        <AnimatePresence>
          {items.map((t) => (
            <m.p key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`max-w-md rounded-full px-5 py-2.5 text-sm font-medium shadow-lg ${t.tone === 'bad' ? 'bg-[#a4452b] text-white' : 'bg-night text-ink'}`}>{t.text}</m.p>
          ))}
        </AnimatePresence>
      </div>
      {ask && (
        <Drawer title={ask.title} onClose={() => ask.resolve(false)}>
          {ask.body && <p className="text-sm text-night/65">{ask.body}</p>}
          <div className="mt-5 flex gap-2"><Button className="flex-1" onClick={() => ask.resolve(true)}>{ask.action}</Button><Button variant="light" className="flex-1" onClick={() => ask.resolve(false)}>Cancel</Button></div>
        </Drawer>
      )}
    </>
  )
}
