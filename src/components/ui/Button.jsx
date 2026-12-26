const base =
  'glass inline-flex items-center justify-center gap-2 rounded-full font-semibold ' +
  'focus-visible:outline-2 focus-visible:outline-offset-3 ' +
  'disabled:pointer-events-none disabled:opacity-45'

const variants = {
  primary: 'glass-light focus-visible:outline-primary',
  secondary: 'glass-dark focus-visible:outline-primary',
  night: 'glass-dark focus-visible:outline-night',
  inverse: 'glass-light focus-visible:outline-ink',
  ghost: 'glass-dark focus-visible:outline-ink',
}

const sizes = { sm: 'px-4 py-2 text-sm', lg: 'px-6 py-3.5 text-base' }

export default function Button({ href, variant = 'primary', size = 'lg', className = '', ...props }) {
  const classes = `${base} ${variants[variant]} ${sizes[size]} ${className}`
  return href ? <a href={href} className={classes} {...props} /> : <button type="button" className={classes} {...props} />
}
