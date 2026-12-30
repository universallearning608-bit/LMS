# Universal Learning Platform: landing page

React + Vite + Tailwind CSS, Framer Motion, Lucide icons.

## Run it
Needs Node 20.19+ or 22.12+.

    npm install
    npm run dev       # local development
    npm run build     # production build in dist/

## Where things live
    src/index.css              design tokens (mirror design.md)
    src/components/ui/         Button, FilterPill, ProgressSteps, ConfirmationCard
    src/landing/site.js        links and contact details
    src/landing/sections/      one file per page section

## Replace before publishing
- Institution names in `sections/TrustedBy.jsx` are samples. List only real institutions that agreed to it.
- Email, phone, address and social links in `site.js` are placeholders.
- Dashboard figures are sample data and are labelled so on the page.
- Feature copy follows the LMS product notes. Confirm each claim is built before launch, including
  parent reports, multi-factor admin sign-in, the audit log and server-marked quizzes.
- Status colours in `index.css` are placeholders until design.md finalises them.
- The hero card and dashboard figures are sample data.
- `/login` and `/login/shibhi` show a demo sign-in page. It is not connected to any server.
  Colleges are listed in `src/auth/colleges.js`; confirm the colour, logo and email domain there.
- Add a privacy notice before collecting demo requests.

## Faculty portal (/teacher)
Dashboard, classes and class workspaces, bulk student import (.docx, .xlsx, .csv), materials, assignments,
quizzes and exams, question bank, attendance, timetable, calendar, announcements, messages, forum, grades,
analytics, reports, profile and settings.

A **class** is an academic group taking one subject (department, programme, year, semester, section
and enrolled students), created by the teacher who takes it; the college admin adds teacher accounts. A **timetable session** is one lecture, practical, tutorial or seminar of a class, with
its date, times, room and delivery mode; only online and hybrid sessions have a meeting link. Attendance is
recorded against a session. Students have one account (the student ID) and can be enrolled in many classes.

Front end only. Data is saved in the browser (`src/portals/teacher/services/teacherApi.js`); replace it with API calls.
Invitations, submissions and quiz attempts are simulated (`services/demo.js`), and so are "opened by" figures on materials.
Institution name, logo and colour come from `src/auth/colleges.js` through `services/tenant.js`.
Word, Excel and CSV files are made and read in `lib/office.js`. Charts use Recharts, loaded only where a chart is drawn.

Needs a server before real use: sign-in and accounts, delivery of email and notifications, student
submissions and exam attempts, plagiarism checks, SCORM/H5P playback, Zoom/Meet/Teams and SIS/ERP/payroll
integrations, scheduled reports, encryption and backups.

## Course materials and learning
Faculty pick a class at `/teacher/materials`, then build units, modules (weeks), topics and content: notes,
video lessons, resources, interactive activities and discussions (tests live in Quizzes and exams). Students use `/student/learn`.
Shared logic and student views are in `src/content/`; editors are in `src/portals/teacher/components/content/`.
Progress for students other than the demo sign-in is sample data. "Download PDF" uses the browser's print box,
coding tests run JavaScript only, and the sample lecture's playback is simulated.

## Demo form
Set `VITE_DEMO_ENDPOINT` (see `.env.example`) to POST requests as JSON.
Without it, the form opens a pre-filled email to the contact address.

## Look
Dark theme with a serif headline and three sample product cards. The moving background is
`landing/LiveGrid.jsx` (a canvas, no image). Fonts are stored in `src/assets/fonts`
and declared in `src/fonts.css`. This differs from design.md (cream background, maroon primary),
so decide which system wins before reusing it in the portals.

No longer used and safe to delete: `src/landing/Backdrop.jsx`, `src/landing/Mascot.jsx`,
`src/assets/aurora.webp`.

## Moving into the main app
Copy `src/landing/`, `src/assets/`, `src/fonts.css`, the four UI components and the font import, and mount
`LandingPage` at `/` with the `LazyMotion` and `MotionConfig` wrappers shown in `App.jsx`.
The tokens in `index.css` are global, so scope them to this page or they will restyle the portals.

## Quizzes and exams

- Faculty: `/teacher/assessments`. Pick a class, then create a quiz or a formal examination in four steps. Track drafts, scheduled, ongoing, completed and closed ones, mark written answers and publish results.
- Students: `/student/exams`. Attempts autosave and are submitted when the time runs out.
- Shared logic is in `src/assessments/`. Everything is saved in this browser; there is no server.

## Assignments
Faculty use `/teacher/assignments` (choose a class, then four steps); students use `/student/assignments`.
Shared rules and views are in `src/assignments/`; faculty screens are in `src/portals/teacher/components/assignments/`.
Frontend only: reminders, the plagiarism score and sample submissions are simulated, and uploaded files stay in this
browser. Notes can be pinned on pictures and text documents; on PDFs and Office files they are listed by page.

## Attendance
Faculty use `/teacher/attendance` (class, date, session, mark, review); students see `/student/attendance`.
One record per student per scheduled session (`session.marks`); corrections are kept in `session.history`.
Late counts as attended. The term of past sessions is sample data.

## Announcements
Faculty use `/teacher/announcements` (class, category, message, preview); students see `/student/announcements`, the dashboard and the bell.
Each announcement is a post on one class (`cls.posts`), so only that class's students see it. Opening or marking it read records the view in `post.views`.

## Messages
One-to-one chats at `/teacher/messages` and `/student/messages`, stored in `data.threads` by student record id. Class-wide notices go through Announcements.
Prof. R. Nair's chat exists only on the student side; presence (online or offline) is made up.

## Student and class management

- `/teacher/class-management`: create, edit, duplicate for the next term, archive, restore and view records. Uses local state only.
- `/teacher/students`: choose a class, then add, import, edit, transfer, deactivate or remove students; "All students" lists everyone.
- Removing, transferring and deactivating change the enrolment status (`active`, `inactive`, `withdrawn`, `removed`). The record, attendance and marks are kept.
- A class with academic records can be archived, not deleted.

## Live classes

`/teacher/live-classes`: choose a class, then schedule an online class with a meeting link. It is stored as an online session, so it also shows in the timetable and attendance, and students of a published class see it at `/student/live-classes`.
