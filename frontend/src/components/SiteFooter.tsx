import { Link } from 'react-router-dom'
import { LogoMark } from './Logo'

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-14 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <div className="flex items-center gap-2.5 font-semibold tracking-tight">
            <LogoMark size={24} />
            AceNext
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">The interview school that listens. Practise out loud, get feedback that quotes you.</p>
        </div>
        <div className="flex gap-16 text-sm">
          <div className="flex flex-col gap-3">
            <p className="font-medium">Product</p>
            <a href="/#how" className="text-muted hover:text-fg">How it works</a>
            <a href="/#report" className="text-muted hover:text-fg">Report card</a>
            <Link to="/signup" className="text-muted hover:text-fg">Get started</Link>
          </div>
          <div className="flex flex-col gap-3">
            <p className="font-medium">Legal</p>
            <Link to="/terms" className="text-muted hover:text-fg">Terms</Link>
            <Link to="/privacy" className="text-muted hover:text-fg">Privacy</Link>
            <Link to="/cookies" className="text-muted hover:text-fg">Cookies</Link>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl border-t border-line px-6 py-6 text-sm text-muted">© {new Date().getFullYear()} AceNext</div>
    </footer>
  )
}
