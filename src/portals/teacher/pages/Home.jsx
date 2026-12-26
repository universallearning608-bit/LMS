import Overview from '../../../components/layout/Overview'

export default function Home() {
  return (
    <Overview
      stats={[['Classes today', '4'], ['Students', '180'], ['To be marked', '23']]}
      listTitle="Waiting for marks"
      rows={[['Lab record 4', 'Database Systems, III year CSE', '12 left'], ['Unit 2 assignment', 'Compiler Design, III year CSE', '8 left'], ['Problem set 3', 'Data Structures, II year CSE', '3 left']]}
    />
  )
}
