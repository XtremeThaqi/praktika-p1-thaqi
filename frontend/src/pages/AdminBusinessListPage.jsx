import { useEffect, useState } from 'react'
import Link from '../components/Link'
import ErrorBox from '../components/admin/ErrorBox'
import PageButtons from '../components/admin/PageButtons'
import { adminRequest, fullErrorMessage, isSessionProblem } from '../lib/admin'
import { businessStatusLabels } from '../lib/business'
import { countLabel } from '../lib/format'
import AdminLayout from './AdminLayout'

const badgeStyles = {
  draft: 'bg-amber-100 text-amber-950',
  published: 'bg-emerald-100 text-emerald-950',
  archived: 'bg-stone-200 text-stone-800',
}

export default function AdminBusinessListPage({ search, navigate, onLogout, onSessionExpired }) {
  const params = new URLSearchParams(search)
  const searchedName = params.get('q') || ''
  const status = params.get('status') || ''
  const page = Number(params.get('page') || 1)
  const [searchText, setSearchText] = useState(searchedName)
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    setSearchText(searchedName)
  }, [searchedName])

  useEffect(() => {
    let active = true
    setList(null)
    setError('')
    adminRequest('/api/admin/businesses' + (search || ''))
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
  function changeFilters(newName, newStatus, newPage = 1) {
    const filters = new URLSearchParams()
    if (newName.trim()) filters.set('q', newName.trim())
    if (newStatus) filters.set('status', newStatus)
    if (newPage > 1) filters.set('page', String(newPage))
    navigate('/admin/businesses' + (filters.size ? '?' + filters : ''))
  }

  async function changeStatus(business, action) {
    const verb = action === 'publish' ? 'publikoni' : 'arkivoni'
    if (!window.confirm(`A dëshironi ta ${verb} biznesin “${business.name}”?`)) return
    setBusyId(business.id)
    setError('')
    try {
      await adminRequest(`/api/admin/businesses/${business.id}/${action}`, { method: 'PATCH' })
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
      title="Bizneset"
      current="businesses"
      navigate={navigate}
      onLogout={onLogout}
      action={
        <Link href="/admin/businesses/new" navigate={navigate} className="button-primary">
          Shto biznes
        </Link>
      }
    >
      <form
        className="grid gap-3 card p-5 sm:grid-cols-[minmax(0,1fr)_180px_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          changeFilters(searchText, status)
        }}
      >
        <label className="text-sm font-semibold">
          Kërko sipas emrit
          <input
            className="field mt-2"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </label>
        <label className="text-sm font-semibold">
          Statusi
          <select
            className="field mt-2"
            value={status}
            onChange={(event) => changeFilters(searchText, event.target.value)}
          >
            <option value="">Të gjitha</option>
            {Object.entries(businessStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="button-secondary self-end" type="submit">
          Kërko
        </button>
      </form>
      {error && (
        <ErrorBox buttonClass="underline" onRetry={list ? null : reload}>
          {error}
        </ErrorBox>
      )}
      {!list && !error && (
        <p role="status" className="mt-6">
          Duke ngarkuar bizneset…
        </p>
      )}
      {list && (
        <>
          <p className="mt-6 text-sm text-muted">
            {countLabel(list.total, 'biznes', 'biznese')} gjithsej
          </p>
          {list.data.length === 0 ? (
            <p className="mt-5 card p-6">Nuk u gjet asnjë biznes.</p>
          ) : (
            <div className="mt-4 overflow-x-auto card">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-mist text-forest">
                  <tr>
                    <th className="p-4">Biznesi</th>
                    <th className="p-4">Kategoria</th>
                    <th className="p-4">Vendbanimi</th>
                    <th className="p-4">Statusi</th>
                    <th className="p-4">Veprimet</th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.map((business) => (
                    <tr key={business.id} className="border-t border-line">
                      <th scope="row" className="p-4 font-semibold">
                        {business.name}
                        {(business.is_demo || business.is_featured) && (
                          <span className="block text-xs font-normal text-muted">
                            {[business.is_featured && 'I veçuar', business.is_demo && 'Demo']
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        )}
                      </th>
                      <td className="p-4">{business.category?.name || '—'}</td>
                      <td className="p-4">{business.settlement?.name || '—'}</td>
                      <td className="p-4">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${badgeStyles[business.status]}`}
                        >
                          {businessStatusLabels[business.status]}
                        </span>
                      </td>
                      <td className="px-4 py-1.5">
                        <div className="flex flex-wrap gap-x-4">
                          <Link
                            href={`/admin/businesses/${business.id}`}
                            navigate={navigate}
                            className="inline-flex min-h-11 items-center font-semibold underline"
                          >
                            Shiko / ndrysho
                          </Link>
                          {business.status === 'published' && (
                            <Link
                              href={`/bizneset/${business.slug}`}
                              navigate={navigate}
                              className="inline-flex min-h-11 items-center underline"
                            >
                              Profili publik
                            </Link>
                          )}
                          {business.status === 'draft' && (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => changeStatus(business, 'publish')}
                              className="text-link"
                            >
                              Publiko
                            </button>
                          )}
                          {business.status !== 'archived' && (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => changeStatus(business, 'archive')}
                              className="text-link text-red-900"
                            >
                              Arkivo
                            </button>
                          )}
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
            onChange={(newPage) => changeFilters(searchedName, status, newPage)}
          />
        </>
      )}
    </AdminLayout>
  )
}
