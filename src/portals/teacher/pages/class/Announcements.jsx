import AnnouncementsBoard from '../../components/announce'
import { useData } from '../../services/teacherApi'

export default function Announcements({ cls }) {
  const { classes } = useData()
  return <AnnouncementsBoard classes={[cls, ...classes.filter((c) => c.id !== cls.id && c.status !== 'archived')]} scope={cls.id} />
}
