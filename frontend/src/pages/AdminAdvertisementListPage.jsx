import { useEffect, useState } from 'react'
import Link from '../components/Link'
import ErrorBox from '../components/admin/ErrorBox'
import PageButtons from '../components/admin/PageButtons'
import { adminRequest, fullErrorMessage, isSessionProblem } from '../lib/admin'
import { advertisementStatusLabels, placementLabels } from '../lib/advertisementLabels'
import { countLabel } from '../lib/format'
import AdminLayout from './AdminLayout'

export default function AdminAdvertisementListPage({
  search,
  navigate,
  onLogout,
  onSessionExpired,
}) {
  const params = new URLSearchParams(search)
  const searchedName = params.get('q') || ''
  const placement = params.get('placement') || ''
  const status = params.get('status') || ''
  const page = Number(params.get('page') || 1)
  const [searchText, setSearchText] = useState(searchedName)
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    setSearchText(searchedName)
  }, [searchedName])
  useEffect(() => {
    let active = true
    setList(null)
    setError('')
    adminRequest('/api/admin/advertisements' + search)
      .then((result) => {
        if (active) setList(result)
      })
      .catch((problem) => {
        if (!active) return
        if (isSessionProblem(problem)) onSessionExpired()
        else setError(problem.message)
      })
    return () => {
      active = false
    }
  }, [search, loadAttempt, onSessionExpired])

  function reload() {
    setLoadAttempt((attempt) => attempt + 1)
  }

  // The filters live in the address bar, so Back and a reload keep them.
  function changeFilters(newName, newPlacement, newStatus, newPage = 1) {
    const filters = new URLSearchParams()
    if (newName.trim()) filters.set('q', newName.trim())
    if (newPlacement) filters.set('placement', newPlacement)
    if (newStatus) filters.set('status', newStatus)
    if (newPage > 1) filters.set('page', String(newPage))
    navigate('/admin/advertisements' + (filters.size ? '?' + filters : ''))
  }

  function toggleAdvertisement(ad) {
    const verb = ad.is_active ? 'çaktivizoni' : 'aktivizoni'
    if (!window.confirm(`A dëshironi ta ${verb} ${fullName(ad)}?`)) return
    sendChange(ad, `/api/admin/advertisements/${ad.id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !ad.is_active }),
    })
  }

  function deleteAdvertisement(ad) {
    if (!window.confirm(`A dëshironi ta fshini ${fullName(ad)}? Biznesi nuk fshihet.`)) return
    sendChange(ad, `/api/admin/advertisements/${ad.id}`, { method: 'DELETE' })
  }

  async function sendChange(ad, path, options) {
    setBusyId(ad.id)
    setError('')
    try {
      await adminRequest(path, options)
      reload()
    } catch (problem) {
      if (isSessionProblem(problem)) onSessionExpired()
      else setError(fullErrorMessage(problem))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AdminLayout
      title="Reklamat"
      current="advertisements"
      navigate={navigate}
      onLogout={onLogout}
      action={
        <Link href="/admin/advertisements/new" navigate={navigate} className="button-primary">
          Shto reklamë
        </Link>
      }
    >
      <form
        className="grid gap-3 card p-5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_170px_170px_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          changeFilters(searchText, placement, status)
        }}
      >
        <label className="min-w-0 text-sm font-semibold">
          Kërko biznesin
          <input
            className="field mt-2"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </label>
        <label className="min-w-0 text-sm font-semibold">
          Pozicioni
          <select
            className="field mt-2"
            value={placement}
            onChange={(event) => changeFilters(searchText, event.target.value, status)}
          >
            <option value="">Të gjitha</option>
            {Object.entries(placementLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 text-sm font-semibold">
          Gjendja
          <select
            className="field mt-2"
            value={status}
            onChange={(event) => changeFilters(searchText, placement, event.target.value)}
          >
            <option value="">Të gjitha</option>
            {Object.entries(advertisementStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button-secondary self-end">
          Kërko
        </button>
      </form>
      {error && <ErrorBox onRetry={list ? null : reload}>{error}</ErrorBox>}
      {!list && !error && (
        <p role="status" className="mt-6">
          Duke ngarkuar reklamat…
        </p>
      )}
      {list && (
        <>
          <p className="mt-6 text-sm text-muted">
            {countLabel(list.total, 'reklamë', 'reklama')} gjithsej
          </p>
          {list.data.length === 0 ? (
            <p className="mt-4 card p-6">Nuk u gjet asnjë reklamë.</p>
          ) : (
            <div className="mt-4 overflow-x-auto card">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-mist text-forest">
                  <tr>
                    <th className="p-4">Reklama</th>
                    <th className="p-4">Pozicioni</th>
                    <th className="p-4">Fillimi / Mbarimi</th>
                    <th className="p-4">Prioriteti</th>
                    <th className="p-4">Gjendja</th>
                    <th className="p-4">Veprimet</th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.map((ad) => (
                    <tr key={ad.id} className="border-t border-line align-top">
                      <th scope="row" className="p-4 font-semibold">
                        <div className="flex items-start gap-3">
                          <img
                            src={ad.image_path}
                            alt=""
                            className="h-12 w-16 rounded bg-paper object-contain"
                            onError={(event) => {
                              event.currentTarget.hidden = true
                            }}
                          />
                          <span>
                            {ad.business.name}
                            {ad.business.status !== 'published' && (
                              <span className="block text-xs font-normal text-red-900">
                                Biznesi nuk është i publikuar
                              </span>
                            )}
                          </span>
                        </div>
                      </th>
                      <td className="p-4">{placementLabels[ad.placement]}</td>
                      <td className="p-4">
                        {ad.starts_at_local.replace('T', ' ')}
                        <br />
                        {ad.ends_at_local.replace('T', ' ')}
                      </td>
                      <td className="p-4">{ad.priority}</td>
                      <td className="p-4">{advertisementStatusLabels[ad.status]}</td>
                      <td className="px-4 py-1.5">
                        <div className="flex flex-wrap gap-x-4">
                          <Link
                            href={`/admin/advertisements/${ad.id}`}
                            navigate={navigate}
                            className="text-link"
                          >
                            Ndrysho
                          </Link>
                          <button
                            type="button"
                            disabled={busyId !== null}
                            className="text-link"
                            onClick={() => toggleAdvertisement(ad)}
                          >
                            {ad.is_active ? 'Çaktivizo' : 'Aktivizo'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId !== null}
                            className="text-link text-red-900"
                            onClick={() => deleteAdvertisement(ad)}
                          >
                            Fshi
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <PageButtons
            page={page}
            list={list}
            onChange={(newPage) => changeFilters(searchedName, placement, status, newPage)}
          />
        </>
      )}
    </AdminLayout>
  )
}

function fullName(ad) {
  return `reklamën #${ad.id} të biznesit “${ad.business.name}”`
}
