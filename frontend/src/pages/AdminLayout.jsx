import { useEffect, useRef, useState } from 'react'
import Link from '../components/Link'
import Logo from '../components/Logo'

const sections = [
  ['dashboard', 'Përmbledhje'],
  ['businesses', 'Bizneset'],
  ['categories', 'Kategoritë'],
  ['settlements', 'Vendbanimet'],
  ['services', 'Shërbimet'],
  ['advertisements', 'Reklamat'],
]

export default function AdminLayout({ title, current, navigate, onLogout, confirmLogout, action, children }) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const nav = useRef(null)
  const [more, setMore] = useState({ left: false, right: false })

  // On phones the sections are one scrolling row: fade the edge that has more
  // tabs behind it, and keep the current tab in view (centred when possible).
  useEffect(() => {
    const row = nav.current
    if (!row) return undefined
    const update = () => setMore({
      left: row.scrollLeft > 2,
      right: row.scrollLeft + row.clientWidth < row.scrollWidth - 2,
    })
    const link = row.querySelector('[aria-current="page"]')
    if (link && row.scrollWidth > row.clientWidth) {
      row.scrollLeft = link.offsetLeft - row.offsetLeft - (row.clientWidth - link.offsetWidth) / 2
    }
    update()
    row.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      row.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [current])

  async function signOut() {
    if (signingOut) return
    if (confirmLogout && !confirmLogout()) return
    setSigningOut(true)
    setError('')
    try {
      await onLogout()
    } catch (problem) {
      setError(problem.message)
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-sky-light">
      <a className="skip-link" href="#main">Kalo te përmbajtja</a>
      <header className="border-b-8 border-ground bg-sky">
        <div className="container flex min-h-20 items-center justify-between gap-3 py-3.5">
          <Logo navigate={navigate} note="Paneli administrues" />
          <div className="flex shrink-0 items-center gap-2.5">
            <Link href="/" navigate={navigate} className="button-secondary min-h-11.5 border-transparent text-base max-md:hidden">Faqja publike</Link>
            <button type="button" onClick={signOut} disabled={signingOut} className="button-secondary min-h-11.5 border-transparent text-base">
              {signingOut ? 'Duke dalë…' : 'Dil'}
            </button>
          </div>
        </div>
      </header>
      <div className="container grid gap-5 pt-4.5 pb-18 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8 md:pt-10 lg:gap-12">
        <div className="relative h-fit min-w-0 max-md:-mx-5">
          <nav ref={nav} aria-label="Navigimi i administrimit" className="flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] max-md:px-5 md:flex-col md:p-0">
            {sections.map(([section, label]) => <Link key={section} href={`/admin/${section}`} navigate={navigate}
              aria-current={current === section ? 'page' : undefined}
              className={`flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-[14px] px-4 font-semibold md:min-h-12.5 md:px-4.5 md:text-lg ${current === section
                ? 'bg-navy text-white'
                : 'hover:bg-sky-soft'}`}>
              {label}
            </Link>)}
            {/* On phones the header has no room for this link. */}
            <Link href="/" navigate={navigate} className="flex min-h-11 shrink-0 items-center rounded-[14px] px-4 font-semibold whitespace-nowrap underline underline-offset-4 md:hidden">
              Faqja publike
            </Link>
          </nav>
          {more.left && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-linear-to-r from-sky-light to-transparent md:hidden" />}
          {more.right && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-linear-to-l from-sky-light to-transparent md:hidden" />}
        </div>
        <main id="main" tabIndex="-1" className="min-w-0">
          {error && <p role="alert" className="alert-error mb-5">{error}</p>}
          <div className="flex min-h-13 flex-wrap items-center justify-between gap-3.5">
            <h1 className="min-w-0 text-4xl leading-none font-bold tracking-[-0.02em] sm:text-[2.75rem]">{title}</h1>
            {action && <div className="w-full sm:w-auto [&>*]:w-full sm:[&>*]:w-auto">{action}</div>}
          </div>
          <div className="mt-4.5 md:mt-6.5">{children}</div>
        </main>
      </div>
    </div>
  )
}
