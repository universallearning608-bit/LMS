import ForumBoard from '../components/forum'
import { useData } from '../services/teacherApi'

export default function Forum() {
  const { classes } = useData()
  return <ForumBoard classes={classes.filter((c) => c.status !== 'archived')} />
}
