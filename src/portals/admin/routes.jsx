import { BookOpen, Building2, House, Settings, UserCog, Users } from 'lucide-react'
import Home from './pages/Home'

/* Served under /admin. A menu item without a page shows a placeholder; add its page to `pages`. */
export default {
  title: 'College admin',
  nav: [
    { path: '', label: 'Home', icon: House },
    { path: '/students', label: 'Students', icon: Users },
    { path: '/faculty', label: 'Faculty', icon: UserCog },
    { path: '/departments', label: 'Departments', icon: Building2 },
    { path: '/courses', label: 'Courses', icon: BookOpen },
    { path: '/settings', label: 'Settings', icon: Settings },
  ],
  pages: { '': Home },
}
