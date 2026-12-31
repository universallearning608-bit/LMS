/* The student's assignments: the list, and one assignment opened from it. */
import { useEffect, useState } from 'react'
import Detail from '../components/assignment/Detail'
import AssignmentList from '../components/AssignmentList'
import { useMyAssignments } from '../components/myAssignments'
import { useFresh } from '../services/badges'

export default function Assignments() {
  const rows = useMyAssignments()
  const unseen = useFresh()['/assignments'].map((x) => x.id).join()
  /* the menu number clears on arrival; the assignments stay marked while the student is on this page */
  const [marked, setMarked] = useState(() => unseen.split(','))
  useEffect(() => { if (unseen) setMarked((m) => [...new Set([...m, ...unseen.split(',')])]) }, [unseen])
  const [openKey, setOpenKey] = useState(() => new URLSearchParams(window.location.search).get('item'))
  /* kept here so that coming back from an assignment leaves the list as it was */
  const [view, setView] = useState({ filter: 'all', classId: new URLSearchParams(window.location.search).get('class') ?? '', selected: '' })
  const row = rows.find((r) => r.key === openKey || r.a.id === openKey)
  const go = (key) => { setOpenKey(key); window.scrollTo(0, 0) }

  if (row) return <Detail key={row.key} row={row} back={() => go(null)} />
  return <AssignmentList rows={rows} marked={marked} view={view} setView={setView} open={go} />
}
