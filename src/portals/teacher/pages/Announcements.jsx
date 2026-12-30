import AnnouncementsBoard from '../components/announce'
import { useData } from '../services/teacherApi'

export default function Announcements() {
  const { classes } = useData()
  return <AnnouncementsBoard classes={classes.filter((c) => c.status !== 'archived')} />
}
