import { useEffect, useState } from 'react'
import { getJson } from '../lib/api'
import SearchForm from '../components/SearchForm'
import Link from '../components/Link'
import BusinessCard, { BusinessCardsLoading } from '../components/BusinessCard'
import CategoryStreet from '../components/CategoryStreet'
import Advertisement from '../components/Advertisement'
export default function HomePage({ navigate }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    Promise.all([
      getJson('/api/categories', controller.signal),
      getJson('/api/featured-businesses', controller.signal),
    ])
      .then(([categories, businesses]) => {
        if (!controller.signal.aborted)
          setData({
            categories: categories.data,
            businesses: businesses.data,
          })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
    return () => controller.abort()
  }, [attempt])
  const loading = !data && !error
  const retryButton = (
    <button
      className="button-secondary mt-4"
      onClick={() => setAttempt(attempt + 1)}
    >
      Provo përsëri
    </button>
  )
  return (
    <>
      <div className="bg-sky">
        <div className="container pt-5 text-center sm:pt-9">
          <h1 className="text-[clamp(2.375rem,12.5vw,5rem)] leading-none font-bold tracking-[-0.02em]">
            Gjeje pranë.
            <br />
            Gjeje në Lipjan.
          </h1>
          <SearchForm
            className="mx-auto mt-6 max-w-[680px] sm:mt-8"
            onSearch={(q) =>
              navigate(`/bizneset${q ? `?q=${encodeURIComponent(q)}` : ''}`)
            }
          />
        </div>
        <section className="mt-3 sm:mt-9" aria-labelledby="categories-title">
          <h2 id="categories-title" className="sr-only">
            Eksploro sipas kategorisë
          </h2>
          {loading && (
            <p role="status" className="sr-only">
              Duke ngarkuar katalogun…
            </p>
          )}
          {error && (
            <div role="alert" className="container pt-6 pb-12 text-center font-medium">
              <p>{error}</p>
              {retryButton}
            </div>
          )}
          {data && data.categories.length === 0 && (
            <p className="container pt-6 pb-12 text-center font-medium">
              Kategoritë nuk janë publikuar ende. Mund t’i shohësh bizneset në katalog.
            </p>
          )}
          {error || data?.categories.length === 0 ? (
            <div className="road" />
          ) : (
            <CategoryStreet categories={data?.categories} navigate={navigate} />
          )}
        </section>
      </div>
      <section className="container pt-11 pb-14 sm:pt-16 sm:pb-18">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <h2 className="section-title">Njih bizneset e zonës</h2>
          <Link href="/bizneset" navigate={navigate} className="text-link">
            Të gjitha bizneset
          </Link>
        </div>
        {error && !data && (
          <div role="alert" className="mt-8 rounded-3xl bg-sky-light p-7">
            <p>Bizneset nuk u ngarkuan.</p>
            {retryButton}
          </div>
        )}
        {(loading || data?.businesses.length > 0) && (
          <div className="mt-8 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {loading && <BusinessCardsLoading />}
            {data?.businesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                navigate={navigate}
              />
            ))}
          </div>
        )}
        {data && data.businesses.length === 0 && (
          <p className="mt-8 rounded-3xl bg-sky-light p-7 text-muted">
            Nuk ka biznese të publikuara për t’u shfaqur këtu ende.
          </p>
        )}
      </section>
      <div className="container">
        <Advertisement placement="home_banner" navigate={navigate} className="mb-14 sm:mb-18" />
      </div>
    </>
  )
}
