import { useEffect, useState } from 'react'
import Link from './Link'
import Icon from './Icon'
import Logo from './Logo'

const navigation = [
  { href: '/', label: 'Ballina' },
  { href: '/bizneset', label: 'Bizneset' },
  { href: '/kontakt', label: 'Kontakt' },
]
const footerLinks = [
  { href: '/bizneset', label: 'Bizneset' },
  { href: '/kontakt', label: 'Reklamo biznesin tënd' },
  { href: '/kontakt', label: 'Kontakt' },
]

export default function SiteLayout({ children, pathname, navigate }) {
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => setMenuOpen(false), [pathname])
  function navigationLinks() {
    return navigation.map((item) => {
      const current =
        pathname === item.href ||
        (item.href === '/bizneset' && pathname.startsWith('/bizneset/'))
      return (
        <Link
          key={item.href}
          href={item.href}
          navigate={navigate}
          aria-current={current ? 'page' : undefined}
          className={`nav-link ${current ? 'nav-link-active' : ''}`}
        >
          {item.label}
        </Link>
      )
    })
  }
  return (
    <div className="flex min-h-screen flex-col">
      <a className="skip-link" href="#main">
        Kalo te përmbajtja
      </a>
      <header className="bg-sky">
        <div className="container flex min-h-20 items-center justify-between gap-4">
          <Logo navigate={navigate} />
          <nav
            className="hidden items-center gap-9 md:flex"
            aria-label="Navigimi kryesor"
          >
            {navigationLinks()}
          </nav>
          <button
            type="button"
            className="-mr-3 inline-flex size-12 shrink-0 items-center justify-center rounded-full md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? 'Mbyll menynë' : 'Hap menynë'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} className="size-6.5" />
          </button>
        </div>
        {menuOpen && (
          <div className="container pb-4 md:hidden">
            <nav
              id="mobile-navigation"
              className="flex flex-col items-start rounded-[22px] bg-white px-6 py-3 text-lg"
              aria-label="Navigimi në telefon"
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setMenuOpen(false)
                  document
                    .querySelector('[aria-controls="mobile-navigation"]')
                    ?.focus()
                }
              }}
            >
              {navigationLinks()}
            </nav>
          </div>
        )}
      </header>
      <main id="main" tabIndex="-1" className="flex flex-1 flex-col">
        {children}
      </main>
      <footer className="bg-navy text-white">
        <div className="container flex flex-col justify-between gap-6 py-9 text-sm md:flex-row md:gap-8">
          <div>
            <p className="text-[1.3125rem] font-semibold">Bizneset e Lipjanit</p>
            <p className="mt-1.5 max-w-[52ch] text-white/80">
              Projekt studentor i praktikës profesionale. Nuk është regjistër
              zyrtar i komunës. Profilet “Demo” janë shembuj të simuluar.
            </p>
          </div>
          <nav
            className="flex flex-wrap items-start gap-x-7 md:shrink-0"
            aria-label="Navigimi në fund të faqes"
          >
            {footerLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                navigate={navigate}
                className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  )
}
