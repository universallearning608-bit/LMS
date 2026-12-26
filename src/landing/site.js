/* Everything here marked PLACEHOLDER must be replaced before publishing. */
export const site = {
  name: 'Learnivora LMS',
  short: 'Learnivora',
  loginUrl: '/login', // the app's shared auth route
  contact: {
    email: 'hello@example.com', // PLACEHOLDER
    phone: '+91 00000 00000', // PLACEHOLDER
    address: 'Your office address, City, India', // PLACEHOLDER
  },
  social: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' }, // PLACEHOLDER
    { label: 'Instagram', href: 'https://www.instagram.com/' }, // PLACEHOLDER
    { label: 'YouTube', href: 'https://www.youtube.com/' }, // PLACEHOLDER
  ],
}

export const nav = [
  { label: 'Platform', href: '#overview' },
  { label: 'Impact', href: '#impact' },
  { label: 'Features', href: '#core-features' },
]

/* The demo form is off the page, so demo buttons open an email instead. */
export const demoUrl = `mailto:${site.contact.email}?subject=${encodeURIComponent('Demo request')}`
