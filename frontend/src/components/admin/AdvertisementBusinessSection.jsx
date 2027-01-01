import { useEffect, useState } from 'react'
import { adminRequest, isSessionProblem } from '../../lib/admin'
import { businessStatusLabels } from '../../lib/business'

export default function AdvertisementBusinessSection({
  business,
  onChoose,
  error,
  onSearchError,
  onSessionExpired,
}) {
  const [open, setOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [searching, setSearching] = useState(false)
  const [foundBusinesses, setFoundBusinesses] = useState([])

  useEffect(() => {
    if (!open) return undefined
    let active = true
    const name = searchText.trim()
    setSearching(true)
    adminRequest('/api/admin/businesses' + (name ? `?q=${encodeURIComponent(name)}` : ''))
      .then((result) => {
        if (!active) return
        setFoundBusinesses(result.data)
        setSearching(false)
      })
      .catch((problem) => {
        if (!active) return
        setSearching(false)
        if (isSessionProblem(problem)) onSessionExpired()
        else onSearchError(problem.message)
      })
    return () => {
      active = false
    }
  }, [searchText, open, onSearchError, onSessionExpired])

  function choose(chosenBusiness) {
    onChoose(chosenBusiness)
    setOpen(false)
    setSearchText('')
  }

  return (
    <section aria-labelledby="business-section-title" className="grid gap-4">
      <p id="business-section-title" className="eyebrow text-forest">
        01 — Biznesi
      </p>
      {business && (
        <p className="rounded-xl border border-line bg-paper p-4 font-semibold">
          {nameWithStatus(business)}
        </p>
      )}
      <button
        type="button"
        className="button-secondary w-fit"
        aria-expanded={open}
        aria-controls="business-choices"
        onClick={() => setOpen(!open)}
      >
        {business ? 'Ndrysho biznesin' : 'Zgjidh biznesin'}
      </button>
      {open && (
        <div id="business-choices" className="rounded-xl border border-line p-3">
          <label htmlFor="business-search" className="text-sm font-semibold">
            Emri i biznesit
          </label>
          <input
            id="business-search"
            autoFocus
            className="field mt-2"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onKeyDown={focusFirstChoice}
            placeholder="Shkruani emrin…"
          />
          {searching && (
            <p role="status" className="mt-3 text-sm">
              Duke kërkuar…
            </p>
          )}
          {!searching && foundBusinesses.length === 0 && (
            <p className="mt-3 text-sm text-muted">Nuk u gjet asnjë biznes.</p>
          )}
          {!searching && foundBusinesses.length > 0 && (
            <div
              className="mt-3 max-h-52 overflow-y-auto"
              role="listbox"
              aria-label="Bizneset e gjetura"
            >
              {foundBusinesses.map((foundBusiness) => (
                <button
                  key={foundBusiness.id}
                  type="button"
                  role="option"
                  aria-selected={String(business?.id) === String(foundBusiness.id)}
                  className="block min-h-11 w-full rounded-lg px-3 py-2 text-left hover:bg-paper focus-visible:outline-2 focus-visible:outline-forest"
                  onKeyDown={focusNextChoice}
                  onClick={() => choose(foundBusiness)}
                >
                  {nameWithStatus(foundBusiness)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {error && <p className="text-sm text-red-900">{error}</p>}
      {business && business.status !== 'published' && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          Ky biznes nuk është i publikuar. Reklama nuk shfaqet publikisht derisa biznesi të
          publikohet.
        </p>
      )}
    </section>
  )
}

function nameWithStatus(business) {
  return `${business.name} · ${businessStatusLabels[business.status] || 'Gjendje e panjohur'}`
}

// The arrow keys move from the search field into the list, and then up and down in it.
function focusFirstChoice(event) {
  if (event.key !== 'ArrowDown') return
  event.preventDefault()
  document.querySelector('#business-choices [role="option"]')?.focus()
}

function focusNextChoice(event) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const choice = event.currentTarget
  const nextChoice =
    event.key === 'ArrowDown' ? choice.nextElementSibling : choice.previousElementSibling
  nextChoice?.focus()
}
