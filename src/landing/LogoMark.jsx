import logo from '../assets/logo.webp'

/** The Learnivora mark on its own, without the name. */
export default function LogoMark({ className = '' }) {
  return <img src={logo} alt="" className={`shrink-0 object-contain ${className}`} />
}
