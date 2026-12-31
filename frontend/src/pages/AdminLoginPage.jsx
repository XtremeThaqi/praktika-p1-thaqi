import { useEffect, useState } from 'react'
import CategoryStreet from '../components/CategoryStreet'
import Link from '../components/Link'
import Logo from '../components/Logo'
import { loginAdmin } from '../lib/admin'
import { getJson } from '../lib/api'

export default function AdminLoginPage({ navigate, onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [categories, setCategories] = useState([])

  // The street is only decoration: without the categories just the road shows.
  useEffect(() => {
    const controller = new AbortController()
    getJson('/api/categories', controller.signal)
      .then((result) => setCategories(result.data.slice(0, 6)))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (busy) return

    setBusy(true)
    setError('')
    try {
      const result = await loginAdmin(email.trim(), password)
      setPassword('')
      onLogin(result.user)
      navigate('/admin/dashboard')
    } catch (problem) {
      setError(problem.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-sky">
      <header className="container flex min-h-20 items-center justify-between gap-3">
        <Logo navigate={navigate} />
        <Link href="/" navigate={navigate} className="text-link shrink-0">
          Faqja publike
        </Link>
      </header>
      <main id="main" tabIndex="-1" className="px-5 pt-3 pb-10 sm:pt-7">
        <div className="mx-auto max-w-[440px] rounded-[28px] bg-white p-7 sm:px-9.5 sm:py-9">
          <h1 className="text-[2.125rem] leading-none font-bold tracking-[-0.02em] sm:text-[2.5rem]">
            Hyr në panel
          </h1>
          <form className="mt-5.5 space-y-4" onSubmit={submit}>
            <label className="block font-semibold" htmlFor="admin-email">
              Emaili
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                className="field mt-1.5"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="block font-semibold" htmlFor="admin-password">
              Fjalëkalimi
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                className="field mt-1.5"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error && <p role="alert" className="alert-error">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="button-primary mt-1.5 w-full"
            >
              {busy ? 'Duke hyrë…' : 'Hyr në panel'}
            </button>
          </form>
        </div>
      </main>
      <div className="mt-auto">
        {categories.length > 0 && (
          <div className="hidden lg:block">
            <CategoryStreet categories={categories} />
          </div>
        )}
        <div className={`road ${categories.length > 0 ? 'lg:hidden' : ''}`} />
      </div>
    </div>
  )
}
