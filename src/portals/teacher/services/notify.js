/* Toasts and confirmations. Call these from anywhere; FeedbackHost in the shell draws them. */
const listeners = new Set()
let items = []
let ask = null
let next = 0

const emit = () => { const snapshot = { items, ask }; listeners.forEach((l) => l(snapshot)) }
export const listen = (l) => { listeners.add(l); l({ items, ask }); return () => listeners.delete(l) }

export function toast(text, tone = 'good') {
  const id = ++next
  items = [...items.slice(-2), { id, text, tone }]
  queueMicrotask(emit)
  setTimeout(() => { items = items.filter((i) => i.id !== id); emit() }, 3500)
}

export function confirm(title, body = '', action = 'Confirm') {
  ask?.resolve(false)
  return new Promise((resolve) => {
    ask = { title, body, action, resolve: (yes) => { ask = null; emit(); resolve(yes) } }
    emit()
  })
}
