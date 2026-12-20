import type { AnchorHTMLAttributes } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { scrollToSection } from './smoothScroll'

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> & { hash: string }

/**
 * A link to a landing page section like "#how". On the landing page it glides there;
 * from any other page it opens the landing page at that section.
 */
export function SectionLink({ hash, children, ...rest }: Props) {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  return (
    <a
      {...rest}
      href={`/${hash}`}
      onClick={(event) => {
        event.preventDefault()
        if (pathname === '/') scrollToSection(hash)
        else navigate(`/${hash}`)
      }}
    >
      {children}
    </a>
  )
}
