import { Link } from 'react-router-dom'
import { Logo } from './components/Logo'
import { primaryButton } from './components/styles'

export default function NotFound() {
  return (
    <div className="grid-paper flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center">
      <Logo />
      <div>
        <h1 className="text-[96px] leading-none font-extrabold tracking-[-0.05em]">404</h1>
        <p className="mt-4 text-muted">This page doesn't exist.</p>
      </div>
      <Link to="/" className={primaryButton}>Go home</Link>
    </div>
  )
}
