/* Keep this first: the faculty store sits in an import cycle with the assignment helpers and must be entered from its own side. */
import '../teacher/services/teacherApi'
import { Activity, ArrowDownUp, BarChart3, Bell, BookMarked, BookOpen, Building2, CalendarCheck, CalendarDays, CalendarRange, ChartLine, ClipboardPen, CreditCard, GraduationCap, History as HistoryIcon, House, KeyRound, Landmark, Megaphone, Network, PieChart, Presentation, School, Settings as Cog, SlidersHorizontal, UserCog, UserRound, Users, UsersRound } from 'lucide-react'
import AdminShell from './components/AdminShell'
import { MyProfile, Settings } from './pages/Account'
import { Billing, ImportExport, InstitutionSettings, Logs } from './pages/Administration'
import Classes from './pages/Classes'
import { Announcements, History, Notifications } from './pages/Communication'
import Educators from './pages/Educators'
import { Departments, Profile, Structure, Years } from './pages/Institution'
import { Assessments, Attendance, Curriculum, Grades, Timetable } from './pages/Operations'
import Overview from './pages/Overview'
import { Roles, Staff, Students } from './pages/People'
import { AcademicReport, Analytics, AttendanceReport, EducatorReport, StudentReport } from './pages/Reports'

/* Served under /admin, in its own frame. [group, path, label, icon, page, permission module, label for schools] */
const nav = [
  ['Main', '', 'Overview', House, Overview],
  ['Institution management', '/institution', 'Institution profile', Landmark, Profile, 'institution'],
  ['Institution management', '/structure', 'Academic structure', Network, Structure, 'institution'],
  ['Institution management', '/years', 'Academic years and semesters', CalendarRange, Years, 'institution', 'Academic years and terms'],
  ['Institution management', '/departments', 'Departments and programmes', Building2, Departments, 'institution', 'Grades and sections'],
  ['People management', '/educators', 'Educator management', UserCog, Educators, 'educators'],
  ['People management', '/students', 'Student directory', GraduationCap, Students, 'students'],
  ['People management', '/staff', 'Staff and administrators', UsersRound, Staff, 'staff'],
  ['People management', '/roles', 'Roles and permissions', KeyRound, Roles, 'staff'],
  ['Academic operations', '/classes', 'Class oversight', BookOpen, Classes, 'classes'],
  ['Academic operations', '/timetable', 'Timetable overview', CalendarDays, Timetable, 'operations'],
  ['Academic operations', '/attendance', 'Attendance monitoring', CalendarCheck, Attendance, 'operations'],
  ['Academic operations', '/assessments', 'Assessments and examinations', ClipboardPen, Assessments, 'operations'],
  ['Academic operations', '/grades', 'Grades and results', School, Grades, 'operations'],
  ['Academic operations', '/curriculum', 'Curriculum monitoring', BookMarked, Curriculum, 'operations'],
  ['Communication', '/announcements', 'Institution announcements', Megaphone, Announcements, 'announcements'],
  ['Communication', '/notifications', 'Notifications', Bell, Notifications, 'announcements'],
  ['Communication', '/history', 'Communication history', HistoryIcon, History, 'announcements'],
  ['Reports and insights', '/academic-performance', 'Academic performance', ChartLine, AcademicReport, 'reports'],
  ['Reports and insights', '/attendance-reports', 'Attendance reports', BarChart3, AttendanceReport, 'reports'],
  ['Reports and insights', '/educator-activity', 'Educator activity', Presentation, EducatorReport, 'reports'],
  ['Reports and insights', '/student-performance', 'Student performance', Users, StudentReport, 'reports'],
  ['Reports and insights', '/analytics', 'Institutional analytics', PieChart, Analytics, 'reports'],
  ['Administration', '/import-export', 'Import and export', ArrowDownUp, ImportExport, 'logs'],
  ['Administration', '/logs', 'Activity and audit logs', Activity, Logs, 'logs'],
  ['Administration', '/institution-settings', 'Institution settings', SlidersHorizontal, InstitutionSettings, 'settings'],
  ['Administration', '/billing', 'Subscription and billing', CreditCard, Billing, 'billing'],
  ['Account', '/profile', 'My profile', UserRound, MyProfile],
  ['Account', '/settings', 'Settings', Cog, Settings],
]

export default {
  title: 'Admin',
  layout: AdminShell,
  nav: nav.map(([group, path, label, icon, , module, school]) => ({ group, path, label, icon, module, school })),
  pages: Object.fromEntries(nav.map(([, path, , , page]) => [path, page])),
}
