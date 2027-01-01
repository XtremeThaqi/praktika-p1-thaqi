import { useEffect, useRef, useState } from 'react'
import Link from '../components/Link'

const sections = [
  ['dashboard', 'Përmbledhje'],
  ['businesses', 'Bizneset'],
  ['categories', 'Kategoritë'],
  ['settlements', 'Vendbanimet'],
  ['services', 'Shërbimet'],
  ['advertisements', 'Reklamat'],
]

export default function AdminLayout({
  title,
  current,
  navigate,
  onLogout,
  confirmLogout,
  action,
  children,
}) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const nav = useRef(null)
  const [more, setMore] = useState({ left: false, right: false })

  // On phones the sections are one scrolling row: fade the edge that has more
  // tabs behind it, and keep the current tab in view (centred when possible).
  useEffect(() => {
    const row = nav.current
    if (!row) return undefined
    const update = () =>
      setMore({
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
    <div className="min-h-screen bg-paper">
      <a className="skip-link" href="#main">
        Kalo te përmbajtja
      </a>
      <header className="border-b border-line bg-white">
        <div className="container flex min-h-20 flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-display text-xl font-semibold text-forest">Bizneset e Lipjanit</p>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              Paneli administrues
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" navigate={navigate} className="button-secondary">
              Faqja publike
            </Link>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="button-primary"
            >
              {signingOut ? 'Duke dalë…' : 'Dil nga paneli'}
            </button>
          </div>
        </div>
      </header>
      <div className="container grid gap-6 py-6 md:grid-cols-[210px_minmax(0,1fr)] md:gap-8 md:py-12">
        <div className="relative h-fit min-w-0">
          <nav
            ref={nav}
            aria-label="Navigimi i administrimit"
            className="flex gap-1 overflow-x-auto [scrollbar-width:thin] rounded-2xl border border-line bg-white p-1.5 md:block md:p-3"
          >
            {sections.map(([section, label]) => (
              <Link
                key={section}
                href={`/admin/${section}`}
                navigate={navigate}
                aria-current={current === section ? 'page' : undefined}
                className={`flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-xl px-4 text-sm font-semibold ${
                  current === section ? 'bg-forest text-white' : 'text-forest hover:bg-mist'
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
          {more.left && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-px left-px w-12 rounded-l-2xl bg-linear-to-r from-white to-transparent md:hidden"
            />
          )}
          {more.right && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-px right-px w-12 rounded-r-2xl bg-linear-to-l from-white to-transparent md:hidden"
            />
          )}
        </div>
        <main id="main" tabIndex="-1" className="min-w-0">
          {error && (
            <p role="alert" className="mb-5 text-red-900">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="section-title min-w-0">{title}</h1>
            {action && (
              <div className="w-full sm:w-auto [&>*]:w-full sm:[&>*]:w-auto">{action}</div>
            )}
          </div>
          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
