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
- `/login` and `/login/shibhi` show the sign-in page. Without the Supabase settings (see Server below) it is a demo.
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

## Curriculum and creating a class
`/teacher/create-class` is a four-step flow: class details, curriculum (typed, uploaded or reused), students, review. Each class has its own curriculum (`cls.curriculum`): one draft and a list of published versions that are never edited. Faculty manage it in the class's Curriculum tab, where assignments, quizzes and timetable sessions can be linked to units. Students see the latest published version at `/student/curriculum`, opened from a class card, and can join classes by code. Shared code is in `src/curriculum/`. Uploaded documents (several PDF, DOCX or XLSX files per curriculum) stay in this browser and their text is not read into the sections.

A curriculum also carries outcome-based education (OBE) mapping: CLOs with Bloom levels, POs and PSOs, the CLO–PO/PSO matrix (0 to 3), CLO links on units, topics, subtopics and assessments, and a Word mapping report. Sample institution POs and PSOs are in `curriculum/obe.js`. Students see the published version and its documents under Curriculum & Syllabus, for classes they are enrolled in only; until there is a server that is a screen rule, not access control.

## Lesson plans and teaching diary
Faculty use `/teacher/teaching` (Weekly Planner, Teaching Diary, Curriculum Progress, Reports); students see `/student/diary`. A plan or diary entry belongs to one timetable session and points at topics of the class's published curriculum, so dates and topics are not entered twice. A topic is behind when its planned date has passed and no diary entry marks it covered. Students see published entries only, without reasons, observations, engagement or remarks; until there is a server, that is a screen rule and the data is still in the browser. "Save as PDF" uses the browser's print box. Shared code is in `src/teaching/`.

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

## Independent courses

Self-contained courses that are not tied to a class or section (frontend only, saved in this browser under `learnivora-courses-v1`).

- Faculty: `/teacher/independent-courses`. Create, edit, duplicate, preview, publish, unpublish, archive; five-step studio with autosave; manage learners, marking, questions, announcements and versions.
- Students: `/student/course-gallery`. Browse, filter, enrol, learn, take assessments, save lessons and get a certificate.
- Public courses go through "Under review"; the reviewer is simulated by buttons on the last studio step. Paid courses show a price only.
- Shared code is in `src/courses/`. Course Materials and class enrolments are unaffected.

## Content bank

`/teacher/content-bank` is the educator's library of reusable resources, questions and collections. Front end only.

- **It publishes nothing.** Course materials imports from it (independent or linked copy) and can save into it; anything added from the bank arrives as a draft.
- **One question store.** `data.bank` is the Question Repository here and the Question bank under Quizzes and exams (`/teacher/questions` shows the same screen). Examinations take their own copy of each question.
- **Where things live.** Rules in `src/contentbank/model.js`, actions in `portals/teacher/services/contentBank.js`, records in the faculty store (`resources`, `folders`, `collections`, `bank`), uploaded files in IndexedDB.
- **For the backend.** Ownership, sharing, institution isolation and storage limits are only applied on screen; a server must enforce them. Colleagues (`educators` in `tenant.js`) and their shared material are sample data.

## Server (Supabase)

Without settings the portals run as a demo on sample data in the browser. With `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`, people sign in with their email and each role only opens its own portal.

On the server so far: sign-in, classes, class codes, joining and requests, who is on the roll, curriculum, the weekly timetable with its dated sessions, holidays, class content with uploaded files, and what each student has opened, finished or answered. Attendance, assignments, exams, announcements, diary, messages and the content bank's own list are still kept in the browser.

Uploaded files go to the private `lms-files` bucket. A student can open a file only once it is part of something published in their class. The free Supabase plan limits total storage.

Set up a project:

1. Run the files in `supabase/migrations/` in the SQL editor, in name order, once each. They only add objects named `lms_`.
2. Turn off public sign-up in the Authentication settings. Accounts are made by the college.
3. For testing, add users under Authentication > Users, then run `supabase/test_accounts.sql`.
4. Copy `.env.example` to `.env.local` and fill in the two Supabase values. Never use the service_role or secret key.

One project serves many colleges. Every table has a `college_id`, foreign keys include it so two colleges' records cannot be linked, and the functions take the college from the signed-in account, never from the browser. Keep to this in new tables. A register number only has to be unique within its college. To add a college, insert a row in `lms_colleges` and an entry in `src/auth/colleges.js`.

The browser cannot read or write the tables. It calls the `lms_` functions at the end of the migration, which check who is asking. `src/server/` holds the browser side: `client.js` (connection), `session.js` (sign-in), `classes.js` (saving and refreshing classes).
