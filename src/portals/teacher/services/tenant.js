/* Who is signed in and for which institution. With a server this comes from the session; nothing else
   in the portal names a college. */
import { colleges, defaultCollege } from '../../../auth/colleges'

export const tenant = {
  id: defaultCollege,
  ...colleges[defaultCollege],
  academicYear: '2026-27',
  yearEnd: '2027-06-30',
  /* the college's teaching periods; change these to match its bell timings */
  periods: [['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'], ['12:00', '13:00'], ['14:00', '15:00'], ['15:00', '16:00'], ['16:00', '17:00']],
  departments: ['Computer Science', 'Information Technology', 'Mathematics'],
  programmes: ['B.Tech CSE', 'B.Tech IT', 'M.Tech CSE', 'B.Sc Computer Science', 'BCA'],
  campuses: ['Main campus'],
}

export const faculty = {
  id: 'f-meera', name: 'Dr. Meera Iyer', initials: 'MI', designation: 'Associate Professor', employeeId: 'SC-F-0142',
  email: 'meera.iyer@shibhicollege.edu', department: 'Computer Science', subjects: ['Data Structures', 'Operating Systems', 'Database Systems'],
}
