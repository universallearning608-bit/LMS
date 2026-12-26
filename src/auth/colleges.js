/*
 * One entry per college on the platform. The login page at /login/<slug> is drawn from it.
 * To add a college, copy an entry and change the values.
 * PLACEHOLDER values must be confirmed with the college before real users see the page.
 */
export const colleges = {
  shibhi: {
    name: 'Shibhi College',
    initials: 'SC', // shown until the college sends a logo
    logo: null, // image URL of the college crest
    colour: '#6ff0bd', // accent on the dark page; replace with the college's colour if it has a light one
    emailExample: 'name@shibhicollege.edu', // PLACEHOLDER domain
  },
}

export const defaultCollege = 'shibhi'
