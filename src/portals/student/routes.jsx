import { BookOpen, Library, CalendarCheck, CalendarDays, ChartColumn, ClipboardPen, FileText, House, Megaphone, MessageCircle, Video, Wallet } from 'lucide-react'
import StudentShell from './components/StudentShell'
import Announcements from './pages/Announcements'
import Assignments from './pages/Assignments'
import Attendance from './pages/Attendance'
import Certificates from './pages/Certificates'
import Courses from './pages/Courses'
import Exams from './pages/Exams'
import Fees from './pages/Fees'
import Home from './pages/Home'
import Learn from './pages/Learn'
import LiveClasses from './pages/LiveClasses'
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
    { path: '/learn', label: 'Learn', icon: Library },
    { path: '/live-classes', label: 'Live classes', icon: Video },
    { path: '/timetable', label: 'Timetable', icon: CalendarDays },
    { path: '/assignments', label: 'Tasks', icon: FileText },
    { path: '/exams', label: 'Exams', icon: ClipboardPen },
    { path: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { path: '/results', label: 'Results', icon: ChartColumn },
    { path: '/announcements', label: 'Notices', icon: Megaphone },
    { path: '/messages', label: 'Messages', icon: MessageCircle },
    { path: '/fees', label: 'Fees', icon: Wallet },
  ],
  pages: {
    '': Home, '/courses': Courses, '/learn': Learn, '/live-classes': LiveClasses, '/timetable': Timetable, '/assignments': Assignments, '/exams': Exams,
    '/attendance': Attendance, '/results': Results, '/announcements': Announcements, '/messages': Messages, '/fees': Fees,
    '/certificates': Certificates, '/profile': Profile,
  },
}
