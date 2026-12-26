import { Award, BookOpen, CalendarCheck, CalendarDays, ChartColumn, ClipboardPen, FileText, House, MessageCircle, Wallet } from 'lucide-react'
import StudentShell from './components/StudentShell'
import Assignments from './pages/Assignments'
import Attendance from './pages/Attendance'
import Certificates from './pages/Certificates'
import Courses from './pages/Courses'
import Exams from './pages/Exams'
import Fees from './pages/Fees'
import Home from './pages/Home'
import Messages from './pages/Messages'
import Profile from './pages/Profile'
import Results from './pages/Results'
import Timetable from './pages/Timetable'

/* Served under /student, in its own frame. /profile is reached from the avatar, so it has no menu item. */
export default {
  title: 'Student',
  layout: StudentShell,
  nav: [
    { path: '', label: 'Home', icon: House },
    { path: '/courses', label: 'Courses', icon: BookOpen },
    { path: '/timetable', label: 'Timetable', icon: CalendarDays },
    { path: '/assignments', label: 'Tasks', icon: FileText },
    { path: '/exams', label: 'Exams', icon: ClipboardPen },
    { path: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { path: '/results', label: 'Results', icon: ChartColumn },
    { path: '/messages', label: 'Messages', icon: MessageCircle },
    { path: '/fees', label: 'Fees', icon: Wallet },
    { path: '/certificates', label: 'Certificates', icon: Award },
  ],
  pages: {
    '': Home, '/courses': Courses, '/timetable': Timetable, '/assignments': Assignments, '/exams': Exams,
    '/attendance': Attendance, '/results': Results, '/messages': Messages, '/fees': Fees,
    '/certificates': Certificates, '/profile': Profile,
  },
}
