import { BookOpen, CalendarCheck, ClipboardCheck, House, Users } from 'lucide-react'
import Home from './pages/Home'

/* Served under /teacher. A menu item without a page shows a placeholder; add its page to `pages`. */
export default {
  title: 'Faculty',
  nav: [
    { path: '', label: 'Home', icon: House },
    { path: '/courses', label: 'My courses', icon: BookOpen },
    { path: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { path: '/marking', label: 'Marking', icon: ClipboardCheck },
    { path: '/students', label: 'Students', icon: Users },
  ],
  pages: { '': Home },
}
