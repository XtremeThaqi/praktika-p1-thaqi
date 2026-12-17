import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { getJson } from '../lib/api'
import BusinessCard from '../components/BusinessCard'
import SearchForm from '../components/SearchForm'
import Link from '../components/Link'
import Advertisement from '../components/Advertisement'
import BusinessMap from '../components/BusinessMap'
import { countLabel, plural } from '../lib/format'
export default function DirectoryPage({ search, navigate }) {
  const params = new URLSearchParams(search)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [options, setOptions] = useState(null)
  const [optionsError, setOptionsError] = useState('')
  const [optionsAttempt, setOptionsAttempt] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const wide = useWideScreen()
  useEffect(() => {
    const controller = new AbortController()
    setResult(null)
    setError('')
    getJson(`/api/businesses${search}`, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
    return () => controller.abort()
  }, [search, attempt])
  useEffect(() => {
    const controller = new AbortController()
    setOptionsError('')
    Promise.all(
      ['categories', 'settlements', 'services'].map((name) =>
        getJson(`/api/${name}`, controller.signal)
      )
    )
      .then(([categories, settlements, services]) => {
        if (!controller.signal.aborted)
          setOptions({
            category: categories.data,
            settlement: settlements.data,
            service: services.data,
          })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setOptionsError(error.message)
      })
    return () => controller.abort()
  }, [optionsAttempt])
  function changeFilter(name, value) {
    const next = new URLSearchParams(search)
    next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    navigate(`/bizneset${next.size ? `?${next}` : ''}`)
  }
  const clearFilters = () => navigate('/bizneset')
  const activeFilters = [
    'category',
    'settlement',
    'service',
    'has_website',
    'has_hours',
  ].filter((name) => params.get(name) && params.get(name) !== '0').length
  const optionName = (name) =>
    options?.[name]?.find((option) => option.slug === params.get(name))?.name ||
    params.get(name)
  const chips = [
    ['category', optionName('category')],
    ['settlement', optionName('settlement')],
    ['service', optionName('service')],
    ['has_website', params.get('has_website') === '1' && 'Vetëm biznese me website'],
    ['has_hours', params.get('has_hours') === '1' && 'Vetëm me orar të publikuar'],
  ].filter(([name, label]) => label && params.get(name) && params.get(name) !== '0')
  return (
    <section className="container py-10 sm:py-14">
      <p className="eyebrow">Katalogu lokal</p>
      <h1 className="page-title mt-4">Gjej atë që të duhet.</h1>
      <p className="mt-4 max-w-2xl leading-7 text-muted">
        Eksploro profilet sipas kategorisë, vendbanimit dhe shërbimeve që të interesojnë.
      </p>
      <div className="mt-7 max-w-3xl">
        <SearchForm
          value={params.get('q') || ''}
          onSearch={(q) => changeFilter('q', q)}
        />
      </div>
      <div className="mt-9 grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-8">
        <div className="contents lg:block lg:space-y-6">
          <aside
            className="rounded-2xl border border-line bg-white p-4 sm:p-5"
            aria-label="Filtrat e katalogut"
          >
            <h2 className="text-lg font-semibold text-forest">
              Filtrat{' '}
              {activeFilters > 0 && (
                <span className="text-muted">({activeFilters})</span>
              )}
            </h2>
            {chips.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2 lg:hidden" aria-label="Filtrat aktivë">
                {chips.map(([name, label]) => (
                  <li key={name}>
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-forest/20 bg-mist px-4 text-sm text-forest"
                      onClick={() => changeFilter(name, '')}
                    >
                      {label}
                      <Icon name="close" className="size-4" />
                      <span className="sr-only">: hiq filtrin</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="button-secondary mt-3 w-full lg:hidden"
              aria-expanded={filtersOpen}
              aria-controls="directory-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <Icon name="filter" className="size-5" />
              {filtersOpen ? 'Mbyll filtrat' : 'Shfaq filtrat'}
            </button>
            <div
              id="directory-filters"
              className={`${filtersOpen ? 'block' : 'hidden'} mt-5 border-t border-line pt-5 lg:mt-4 lg:block lg:border-0 lg:pt-0`}
            >
              {!options && !optionsError && (
                <p role="status" className="text-sm">
                  Duke ngarkuar filtrat…
                </p>
              )}
              {optionsError && (
                <div role="alert">
                  <p className="text-sm">Filtrat nuk u ngarkuan.</p>
                  <button
                    className="button-secondary mt-3"
                    onClick={() => setOptionsAttempt(optionsAttempt + 1)}
                  >
                    Riprovo filtrat
                  </button>
                </div>
              )}
              {options && (
                <div className="space-y-5">
                  {[
                    ['category', 'Kategoria', 'Të gjitha kategoritë'],
                    ['settlement', 'Vendbanimi', 'Të gjitha vendbanimet'],
                    ['service', 'Shërbimi', 'Të gjitha shërbimet'],
                  ].map(([name, label, placeholder]) => (
                    <label
                      key={name}
                      className="block text-sm font-medium"
                      htmlFor={name}
                    >
                      {label}
                      <select
                        id={name}
                        className="field mt-2 text-sm"
                        value={params.get(name) || ''}
                        onChange={(event) =>
                          changeFilter(name, event.target.value)
                        }
                      >
                        <option value="">{placeholder}</option>
                        {options[name].map((option) => (
                          <option key={option.id} value={option.slug}>
                            {option.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
              <div className="mt-6 space-y-3 border-t border-line pt-5">
                {[
                  ['has_website', 'Vetëm biznese me website'],
                  ['has_hours', 'Vetëm me orar të publikuar'],
                ].map(([name, label]) => (
                  <label
                    key={name}
                    className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={params.get(name) === '1'}
                      onChange={(event) =>
                        changeFilter(name, event.target.checked ? '1' : '')
                      }
                      className="size-5 shrink-0 accent-forest"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="button-secondary mt-5 w-full"
                onClick={clearFilters}
              >
                Pastro filtrat
              </button>
            </div>
          </aside>
          {wide && (
            <Advertisement placement="results_sidebar" navigate={navigate} />
          )}
        </div>
        <div className="order-2 min-w-0 lg:order-none">
          <h2 className="sr-only">Rezultatet e kërkimit</h2>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <p role="status" className="font-semibold text-forest">
              {result
                ? countLabel(result.meta.total, 'biznes i gjetur', 'biznese të gjetura')
                : error
                  ? 'Kërkimi nuk u përfundua'
                  : 'Duke ngarkuar bizneset…'}
            </p>
            <label className="flex items-center gap-3 text-sm font-medium" htmlFor="sort">
              Renditja
              <select
                id="sort"
                className="field w-auto max-w-full text-sm"
                value={params.get('sort') || 'name_asc'}
                onChange={(event) => changeFilter('sort', event.target.value)}
              >
                <option value="name_asc">Emri A–Z</option>
                <option value="name_desc">Emri Z–A</option>
                <option value="newest">Më të rejat</option>
              </select>
            </label>
          </div>
          {!result && !error && (
            <div
              className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
              aria-hidden="true"
            >
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-2xl border border-line bg-white"
                >
                  <div className="aspect-[16/10] bg-sage" />
                  <div className="space-y-3 p-5">
                    <div className="h-3 w-20 rounded bg-sage" />
                    <div className="h-6 w-3/4 rounded bg-sage" />
                    <div className="h-4 w-1/2 rounded bg-sage" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-line bg-white p-8"
            >
              <h2 className="section-title text-2xl">
                Nuk mund t’i shfaqim bizneset.
              </h2>
              <p className="mt-4 text-muted">{error}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  className="button-primary"
                  onClick={() => setAttempt(attempt + 1)}
                >
                  Provo përsëri
                </button>
                <button className="button-secondary" onClick={clearFilters}>
                  Pastro filtrat
                </button>
              </div>
            </div>
          )}
          {result && result.data.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-8 text-center">
              <h2 className="section-title text-2xl">
                {result.meta.total > 0
                  ? 'Kjo faqe nuk ka biznese.'
                  : 'Nuk u gjet asnjë biznes.'}
              </h2>
              <p className="mt-4 text-muted">
                Provo një kërkim tjetër ose pastro filtrat për të parë
                katalogun.
              </p>
              <button className="button-primary mt-6" onClick={clearFilters}>
                Pastro filtrat
              </button>
            </div>
          )}
          {result && result.data.length > 0 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.data.map((business) => (
                  <BusinessCard
                    key={business.id}
                    business={business}
                    navigate={navigate}
                  />
                ))}
              </div>
              {!wide && (
                <div className="mt-8">
                  <Advertisement placement="results_sidebar" navigate={navigate} />
                </div>
              )}
              <Pagination
                meta={result.meta}
                search={search}
                navigate={navigate}
              />
              <BusinessMap
                businesses={result.data}
                navigate={navigate}
                title="Bizneset e kësaj faqeje"
              />
            </>
          )}
        </div>
      </div>
    </section>
  )
}
function Pagination({ meta, search, navigate }) {
  function pageUrl(page) {
    const params = new URLSearchParams(search)
    params.set('page', page)
    return `/bizneset?${params}`
  }
  const pages = [
    ...new Set([
      1,
      meta.current_page - 1,
      meta.current_page,
      meta.current_page + 1,
      meta.last_page,
    ]),
  ]
    .filter((page) => page >= 1 && page <= meta.last_page)
    .sort((a, b) => a - b)
  return (
    <nav
      aria-label="Faqet e rezultateve"
      className="mt-10 border-t border-line pt-6"
    >
      <p className="text-sm text-muted">
        {meta.from}–{meta.to} nga {meta.total} {plural(meta.total, 'biznes', 'biznese')} · Faqja{' '}
        {meta.current_page} nga {meta.last_page}
      </p>
      {meta.last_page > 1 && <div className="mt-4 flex flex-wrap items-center gap-2">
        {meta.current_page > 1 ? (
          <Link
            href={pageUrl(meta.current_page - 1)}
            navigate={navigate}
            className="button-secondary"
          >
            <span aria-hidden="true">←</span>
            <span className="sr-only sm:not-sr-only">Faqja e mëparshme</span>
          </Link>
        ) : (
          <span className="button-secondary opacity-40" aria-disabled="true">
            <span aria-hidden="true">←</span>
            <span className="sr-only sm:not-sr-only">Faqja e mëparshme</span>
          </span>
        )}
        {pages.map((page, index) => (
          <span key={page} className="flex items-center gap-2">
            {index > 0 && page > pages[index - 1] + 1 && (
              <span aria-hidden="true">…</span>
            )}
            <Link
              href={pageUrl(page)}
              navigate={navigate}
              aria-label={`Faqja ${page}`}
              aria-current={page === meta.current_page ? 'page' : undefined}
              className={
                page === meta.current_page
                  ? 'button-primary min-w-12 px-4'
                  : 'button-secondary min-w-12 px-4'
              }
            >
              {page}
            </Link>
          </span>
        ))}
        {meta.current_page < meta.last_page ? (
          <Link
            href={pageUrl(meta.current_page + 1)}
            navigate={navigate}
            className="button-secondary"
          >
            <span className="sr-only sm:not-sr-only">Faqja tjetër</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span className="button-secondary opacity-40" aria-disabled="true">
            <span className="sr-only sm:not-sr-only">Faqja tjetër</span>
            <span aria-hidden="true">→</span>
          </span>
        )}
      </div>}
    </nav>
  )
}

// One sponsored slot per page: in the sidebar on large screens, after the
// results on smaller ones (so it is near the results, not after the map).
function useWideScreen() {
  const query = '(min-width: 64rem)'
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setWide(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return wide
}
