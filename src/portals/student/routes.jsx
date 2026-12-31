import { BookOpen, CalendarCheck, CalendarDays, ChartColumn, ClipboardPen, FileText, House, Megaphone, MessageCircle, MessagesSquare, NotebookPen, MonitorPlay, Video, Wallet } from 'lucide-react'
import StudentShell from './components/StudentShell'
import Announcements from './pages/Announcements'
import Assignments from './pages/Assignments'
import Attendance from './pages/Attendance'
import Certificates from './pages/Certificates'
import CourseGallery from './pages/CourseGallery'
import Courses from './pages/Courses'
import Diary from './pages/Diary'
import Discussions from './pages/Discussions'
import Exams from './pages/Exams'
import Fees from './pages/Fees'
import Home from './pages/Home'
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
    { path: '/timetable', label: 'Timetable', icon: CalendarDays },
    { path: '/courses', label: 'Classes', icon: BookOpen },
    { path: '/live-classes', label: 'Live classes', icon: Video },
    { path: '/announcements', label: 'Notices', icon: Megaphone },
    { path: '/assignments', label: 'Assignments', icon: FileText },
    { path: '/exams', label: 'Exams', icon: ClipboardPen },
    { path: '/results', label: 'Results', icon: ChartColumn },
    { path: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { path: '/discussions', label: 'Discussions', icon: MessagesSquare },
    { path: '/diary', label: 'Class diary', icon: NotebookPen },
    { path: '/course-gallery', label: 'Self-paced', icon: MonitorPlay },
    { path: '/fees', label: 'Fees', icon: Wallet },
    { path: '/messages', label: 'Messages', icon: MessageCircle },
  ],
  pages: {
    '': Home, '/courses': Courses, '/course-gallery': CourseGallery, '/curriculum': Courses, '/diary': Diary, '/discussions': Discussions, '/live-classes': LiveClasses, '/timetable': Timetable, '/assignments': Assignments, '/exams': Exams,
    '/attendance': Attendance, '/results': Results, '/announcements': Announcements, '/messages': Messages, '/fees': Fees,
    '/certificates': Certificates, '/profile': Profile,
  },
}
