import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { getJson } from '../lib/api'
import BusinessCard, { BusinessCardsLoading } from '../components/BusinessCard'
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
    <>
      <div className="border-b-12 border-ground bg-sky">
        <div className="container pt-3 pb-7.5 sm:pt-7 sm:pb-11">
          <h1 className="page-title">Gjej atë që të duhet.</h1>
          <SearchForm
            className="mt-6 max-w-[760px]"
            value={params.get('q') || ''}
            onSearch={(q) => changeFilter('q', q)}
          />
        </div>
      </div>
      <div className="container grid min-w-0 items-start gap-7 pt-7 pb-18 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-11 lg:pt-11">
        <div className="min-w-0">
          <aside aria-label="Filtrat e katalogut">
            <h2 className="sr-only">Filtrat</h2>
            {chips.length > 0 && (
              <ul className="mb-3 flex flex-wrap gap-2 lg:hidden" aria-label="Filtrat aktivë">
                {chips.map(([name, label]) => (
                  <li key={name}>
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-sky-soft px-4 text-left font-medium"
                      onClick={() => changeFilter(name, '')}
                    >
                      {label}
                      <Icon name="close" className="size-4 shrink-0" />
                      <span className="sr-only">: hiq filtrin</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="button-secondary w-full lg:hidden"
              aria-expanded={filtersOpen}
              aria-controls="directory-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              {filtersOpen ? 'Mbyll filtrat' : 'Shfaq filtrat'}
              {activeFilters > 0 && ` (${activeFilters})`}
            </button>
            <div
              id="directory-filters"
              className={`${filtersOpen ? 'block' : 'hidden'} mt-6 lg:mt-0 lg:block`}
            >
              {!options && !optionsError && (
                <p role="status">Duke ngarkuar filtrat…</p>
              )}
              {optionsError && (
                <div role="alert">
                  <p>Filtrat nuk u ngarkuan.</p>
                  <button
                    className="button-secondary mt-3"
                    onClick={() => setOptionsAttempt(optionsAttempt + 1)}
                  >
                    Riprovo filtrat
                  </button>
                </div>
              )}
              {options && (
                <div className="space-y-4.5">
                  {[
                    ['category', 'Kategoria', 'Të gjitha kategoritë'],
                    ['settlement', 'Vendbanimi', 'Të gjitha vendbanimet'],
                    ['service', 'Shërbimi', 'Të gjitha shërbimet'],
                  ].map(([name, label, placeholder]) => (
                    <label key={name} className="block font-semibold" htmlFor={name}>
                      {label}
                      <select
                        id={name}
                        className="field mt-1.5"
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
              <div className="mt-3">
                {[
                  ['has_website', 'Vetëm biznese me website'],
                  ['has_hours', 'Vetëm me orar të publikuar'],
                ].map(([name, label]) => (
                  <label
                    key={name}
                    className="flex min-h-11 cursor-pointer items-center gap-3 font-medium"
                  >
                    <input
                      type="checkbox"
                      checked={params.get(name) === '1'}
                      onChange={(event) =>
                        changeFilter(name, event.target.checked ? '1' : '')
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="button-secondary mt-3 w-full"
                onClick={clearFilters}
              >
                Pastro filtrat
              </button>
            </div>
          </aside>
          {wide && (
            <Advertisement placement="results_sidebar" navigate={navigate} className="mt-6.5" />
          )}
        </div>
        <div className="min-w-0">
          <h2 className="sr-only">Rezultatet e kërkimit</h2>
          <div className="mb-5.5 flex items-center justify-between gap-4">
            <p role="status" className="text-lg leading-tight font-semibold sm:text-[1.3125rem]">
              {result
                ? countLabel(result.meta.total, 'biznes i gjetur', 'biznese të gjetura')
                : error
                  ? 'Kërkimi nuk u përfundua'
                  : 'Duke ngarkuar bizneset…'}
            </p>
            <label className="shrink-0" htmlFor="sort">
              <span className="sr-only">Renditja</span>
              <select
                id="sort"
                className="field w-36 sm:w-42"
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
            <div className="grid gap-x-5.5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              <BusinessCardsLoading />
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-3xl bg-sky-light p-7 sm:p-9">
              <h2 className="card-title">Nuk mund t’i shfaqim bizneset.</h2>
              <p className="mt-3 text-muted">{error}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  className="button-dark"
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
            <div className="rounded-3xl bg-sky-light p-7 text-center sm:p-9">
              <h2 className="card-title">
                {result.meta.total > 0
                  ? 'Kjo faqe nuk ka biznese.'
                  : 'Nuk u gjet asnjë biznes.'}
              </h2>
              <p className="mt-3 text-muted">
                Provo një kërkim tjetër ose pastro filtrat për të parë
                katalogun.
              </p>
              <button className="button-dark mt-6" onClick={clearFilters}>
                Pastro filtrat
              </button>
            </div>
          )}
          {result && result.data.length > 0 && (
            <>
              <div className="grid gap-x-5.5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                {result.data.map((business) => (
                  <BusinessCard
                    key={business.id}
                    business={business}
                    navigate={navigate}
                  />
                ))}
              </div>
              {!wide && (
                <Advertisement placement="results_sidebar" navigate={navigate} className="mt-8" />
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
    </>
  )
}
const pageButton =
  'inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border-[1.5px] px-4 font-semibold hover:border-navy'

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
    <nav aria-label="Faqet e rezultateve" className="mt-8.5">
      {meta.last_page > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {meta.current_page > 1 && (
            <Link
              href={pageUrl(meta.current_page - 1)}
              navigate={navigate}
              className={`${pageButton} border-line-strong`}
            >
              <span className="sm:hidden" aria-hidden="true">←</span>
              <span className="sr-only sm:not-sr-only">Faqja e mëparshme</span>
            </Link>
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
                    ? `${pageButton} border-navy bg-navy text-white`
                    : `${pageButton} border-line-strong`
                }
              >
                {page}
              </Link>
            </span>
          ))}
          {meta.current_page < meta.last_page && (
            <Link
              href={pageUrl(meta.current_page + 1)}
              navigate={navigate}
              className={`${pageButton} border-line-strong`}
            >
              Faqja tjetër
            </Link>
          )}
        </div>
      )}
      <p className="text-sm text-muted">
        {meta.from}–{meta.to} nga {meta.total} {plural(meta.total, 'biznes', 'biznese')} · Faqja{' '}
        {meta.current_page} nga {meta.last_page}
      </p>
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
