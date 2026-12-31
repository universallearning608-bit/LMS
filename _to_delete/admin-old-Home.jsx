import Overview from '../../../components/layout/Overview'

export default function Home() {
  return (
    <Overview
      stats={[['Students', '1,240'], ['Faculty', '68'], ['Departments', '7']]}
      listTitle="Waiting for approval"
      rows={[['Medical leave, 3 days', 'Student, II year ECE', 'Review'], ['Elective change', 'Student, III year CSE', 'Review'], ['Revaluation request', 'Student, II year MECH', 'Review']]}
    />
  )
}
