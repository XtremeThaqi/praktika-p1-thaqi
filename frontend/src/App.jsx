import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import SiteLayout from './components/SiteLayout'
import Link from './components/Link'
import ContactPage from './pages/ContactPage'
import DirectoryPage from './pages/DirectoryPage'
import BusinessPage from './pages/BusinessPage'
import HomePage from './pages/HomePage'
import { describePage } from './lib/meta'

// The admin panel (and its map picker) loads only when someone opens /admin.
const AdminArea = lazy(() => import('./pages/AdminArea'))

const publicTitles = {
  '/': 'Ballina',
  '/bizneset': 'Bizneset',
  '/kontakt': 'Kontakt',
}
const adminTitles = {
  '/admin/login': 'Hyrja në administrim',
  '/admin/dashboard': 'Paneli administrues',
  '/admin/businesses': 'Menaxhimi i bizneseve',
  '/admin/businesses/new': 'Shto biznes',
  '/admin/categories': 'Menaxhimi i kategorive',
  '/admin/settlements': 'Menaxhimi i vendbanimeve',
  '/admin/services': 'Menaxhimi i shërbimeve',
  '/admin/advertisements': 'Menaxhimi i reklamave',
  '/admin/advertisements/new': 'Shto reklamë',
}

function pageTitle(pathname) {
  const title = publicTitles[pathname] || adminTitles[pathname]
  if (title) return title
  if (pathname.startsWith('/admin/businesses/')) return 'Ndrysho biznesin'
  if (pathname.startsWith('/admin/advertisements/')) return 'Ndrysho reklamën'
  if (pathname.startsWith('/bizneset/')) return 'Profili i biznesit'
  return 'Faqja nuk u gjet'
}

// The pages with a title above, and the edit forms, for example /admin/businesses/12.
function isAdminPage(pathname) {
  return pathname in adminTitles || /^\/admin\/(businesses|advertisements)\/\d+$/.test(pathname)
}

function currentLocation() {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
  }
}
export default function App() {
  const [location, setLocation] = useState(currentLocation)
  useEffect(() => {
    document.title = `${pageTitle(location.pathname)} · Bizneset e Lipjanit`
    describePage(location.pathname)
    document.getElementById('main')?.focus({
      preventScroll: true,
    })
  }, [location.pathname])
  useEffect(() => {
    const restore = () => setLocation(currentLocation())
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  const navigate = useCallback((href) => {
    window.history.pushState(null, '', href)
    setLocation(currentLocation())
    window.scrollTo(0, 0)
  }, [])

  if (isAdminPage(location.pathname)) {
    return (
      <Suspense
        fallback={
          <p role="status" className="container py-10">
            Duke ngarkuar panelin…
          </p>
        }
      >
        <AdminArea pathname={location.pathname} search={location.search} navigate={navigate} />
      </Suspense>
    )
  }
  let page
  if (location.pathname === '/') {
    page = <HomePage navigate={navigate} />
  } else if (location.pathname === '/bizneset') {
    page = <DirectoryPage search={location.search} navigate={navigate} />
  } else if (/^\/bizneset\/[^/]+$/.test(location.pathname)) {
    page = (
      <BusinessPage
        key={location.pathname}
        slug={location.pathname.split('/')[2]}
        navigate={navigate}
      />
    )
  } else if (location.pathname === '/kontakt') {
    page = <ContactPage navigate={navigate} />
  } else {
    page = (
      <section className="container py-10 sm:py-14">
        <h1 className="page-title">Faqja nuk u gjet.</h1>
        <Link href="/" navigate={navigate} className="button-primary mt-8">
          Kthehu në ballinë
        </Link>
      </section>
    )
  }
  return (
    <SiteLayout pathname={location.pathname} navigate={navigate}>
      {page}
    </SiteLayout>
  )
}
