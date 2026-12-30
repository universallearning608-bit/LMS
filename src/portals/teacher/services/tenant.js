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
  storage: { institutionMB: 20480, educatorMB: 2048, maxFileMB: 100 },
}

/* other educators of this college, to share with. The admin's account list will supply these. */
export const educators = [
  { id: 'f-arjun', name: 'Prof. Arjun Nair', department: 'Computer Science' },
  { id: 'f-nisha', name: 'Dr. Nisha Verma', department: 'Information Technology' },
  { id: 'f-rahul', name: 'Dr. Rahul Bose', department: 'Mathematics' },
  { id: 'f-sana', name: 'Ms. Sana Khan', department: 'Computer Science' },
]

export const faculty = {
  id: 'f-meera', name: 'Dr. Meera Iyer', initials: 'MI', designation: 'Associate Professor', employeeId: 'SC-F-0142',
  email: 'meera.iyer@shibhicollege.edu', department: 'Computer Science', subjects: ['Data Structures', 'Operating Systems', 'Database Systems'],
}
