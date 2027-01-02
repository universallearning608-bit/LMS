import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import { startSession } from './server/session'

const root = createRoot(document.getElementById('root'))

async function start() {
  if (!(await startSession())) return
  /* loaded after sign-in: the portals read who is signed in as they load */
  const [{ default: App }, { startData }] = await Promise.all([import('./App'), import('./portals/teacher/services/teacherApi')])
  await startData()
  root.render(<StrictMode><App /></StrictMode>)
}

start().catch((e) => {
  console.error(e)
  root.render(
    <p role="alert" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
      The portal could not be opened. Check your connection, then <a href={window.location.href} style={{ textDecoration: 'underline' }}>try again</a>.
    </p>,
  )
})
