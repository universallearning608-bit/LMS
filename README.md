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
