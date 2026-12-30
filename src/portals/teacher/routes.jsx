import { BarChart3, BookOpen, CalendarCheck, CalendarDays, CalendarRange, ClipboardCheck, ClipboardPen, FolderOpen, GraduationCap, House, Library, Megaphone, MessageCircle, MessagesSquare, NotebookPen, School, Settings as Cog, Store, UserRound, Users, Video } from 'lucide-react'
import TeacherShell from './components/TeacherShell'
import Announcements from './pages/Announcements'
import AssessmentsPage from './pages/AssessmentsPage'
import AssignmentsPage from './pages/AssignmentsPage'
import AttendancePage from './pages/AttendancePage'
import Calendar from './pages/Calendar'
import ContentBank from './pages/ContentBank'
import ClassSpace from './pages/ClassSpace'
import ClassManagement from './pages/ClassManagement'
import Classes from './pages/Classes'
import CreateClass from './pages/CreateClass'
import Forum from './pages/Forum'
import GradesPage from './pages/GradesPage'
import Home from './pages/Home'
import IndependentCourses from './pages/IndependentCourses'
import LiveClasses from './pages/LiveClasses'
import MaterialsPage from './pages/MaterialsPage'
import Messages from './pages/Messages'
import Profile from './pages/Profile'
import QuestionBank from './pages/QuestionBank'
import Reports from './pages/Reports'
import SettingsPage from './pages/SettingsPage'
import StudentsPage from './pages/StudentsPage'
import Teaching from './pages/Teaching'
import Timetable from './pages/Timetable'

/* Served under /teacher. One class opens at /teacher/class?id=...&tab=..., which has no menu item.
   The question bank has none either: it opens from Quizzes and exams. */
const nav = [
  ['Main', '', 'Overview', House, Home],
  ['Main', '/classes', 'My classes', BookOpen, Classes, 'Classes'],
  ['Main', '/timetable', 'Timetable', CalendarDays, Timetable],
  ['Main', '/calendar', 'Calendar', CalendarRange, Calendar],
  ['Academics', '/teaching', 'Lesson plans and diary', NotebookPen, Teaching, 'Diary'],
  ['Academics', '/materials', 'Course materials', FolderOpen, MaterialsPage],
  ['Academics', '/content-bank', 'Content bank', Library, ContentBank, 'Bank'],
  ['Academics', '/independent-courses', 'Independent courses', Store, IndependentCourses],
  ['Academics', '/assignments', 'Assignments', ClipboardCheck, AssignmentsPage, 'Tasks'],
  ['Academics', '/assessments', 'Quizzes and exams', ClipboardPen, AssessmentsPage],
  ['Academics', '/attendance', 'Attendance', CalendarCheck, AttendancePage],
  ['Academics', '/live-classes', 'Live classes', Video, LiveClasses],
  ['Academics', '/grades', 'Grades and results', GraduationCap, GradesPage],
  ['Communication', '/announcements', 'Announcements', Megaphone, Announcements],
  ['Communication', '/messages', 'Messages', MessageCircle, Messages],
  ['Communication', '/forum', 'Discussion forum', MessagesSquare, Forum],
  ['Management', '/class-management', 'Class management', School, ClassManagement],
  ['Management', '/students', 'Student management', Users, StudentsPage],
  ['Management', '/reports', 'Reports and analytics', BarChart3, Reports],
  ['Account', '/profile', 'My profile', UserRound, Profile],
  ['Account', '/settings', 'Settings', Cog, SettingsPage],
]

export default {
  title: 'Faculty',
  layout: TeacherShell,
  nav: nav.map(([group, path, label, icon, , short]) => ({ group, path, label, icon, short })),
  pages: { ...Object.fromEntries(nav.map(([, path, , , page]) => [path, page])), '/class': ClassSpace, '/create-class': CreateClass, '/questions': QuestionBank },
}
