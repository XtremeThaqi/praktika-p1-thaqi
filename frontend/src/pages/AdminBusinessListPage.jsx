import { useEffect, useState } from 'react'
import CategoryDot from '../components/CategoryDot'
import Link from '../components/Link'
import ListPages from '../components/ListPages'
import ListPhoto from '../components/ListPhoto'
import ListSearch from '../components/ListSearch'
import StatusLabel from '../components/StatusLabel'
import { adminRequest } from '../lib/admin'
import AdminLayout from './AdminLayout'
import { countLabel } from '../lib/format'

const statusLabels = {
  draft: 'Draft',
  published: 'I publikuar',
  archived: 'I arkivuar',
}
const statusTones = { draft: 'yellow', published: 'green', archived: 'grey' }

export default function AdminBusinessListPage({ search, navigate, onLogout, onSessionExpired }) {
  const params = new URLSearchParams(search)
  const q = params.get('q') || ''
  const status = params.get('status') || ''
  const [query, setQuery] = useState(q)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    setQuery(q)
  }, [q])

  useEffect(() => {
    let active = true
    setResult(null)
    setError('')
    adminRequest('/api/admin/businesses' + (search || ''))
      .then((data) => { if (active) setResult(data) })
      .catch((problem) => {
        if (!active) return
        if (problem.status === 401 || problem.status === 403) onSessionExpired()
        else setError(problem.message)
      })
    return () => { active = false }
  }, [search, retry, onSessionExpired])

  function changeFilters(nextQuery, nextStatus, nextPage = 1) {
    const next = new URLSearchParams()
    if (nextQuery.trim()) next.set('q', nextQuery.trim())
    if (nextStatus) next.set('status', nextStatus)
    if (nextPage > 1) next.set('page', String(nextPage))
    navigate('/admin/businesses' + (next.size ? '?' + next : ''))
  }

  async function changeStatus(business, action) {
    const verb = action === 'publish' ? 'publikoni' : 'arkivoni'
    if (!window.confirm(`A dëshironi ta ${verb} biznesin “${business.name}”?`)) return
    setBusyId(business.id)
    setError('')
    try {
      await adminRequest(`/api/admin/businesses/${business.id}/${action}`, { method: 'PATCH' })
      setRetry((value) => value + 1)
    } catch (problem) {
      if (problem.status === 401 || problem.status === 403) onSessionExpired()
      else setError(Object.values(problem.errors || {}).flat().join(' ') || problem.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AdminLayout title="Bizneset" current="businesses" navigate={navigate} onLogout={onLogout}
      action={<Link href="/admin/businesses/new" navigate={navigate} className="button-primary">Shto biznes</Link>}>
      <form className="flex flex-wrap gap-3"
        onSubmit={(event) => { event.preventDefault(); changeFilters(query, status) }}>
        <ListSearch label="Kërko sipas emrit" value={query} onChange={setQuery} />
        <select aria-label="Statusi" className="field w-auto flex-1 sm:w-45 sm:flex-none" value={status} onChange={(event) => changeFilters(query, event.target.value)}>
          <option value="">Të gjitha</option>
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button className="button-secondary min-h-12.5" type="submit">Kërko</button>
      </form>
      {error && <div role="alert" className="alert-error mt-5">
        {error} {!result && <button type="button" className="font-semibold underline" onClick={() => setRetry((value) => value + 1)}>Provo përsëri</button>}
      </div>}
      {!result && !error && <p role="status" className="mt-6">Duke ngarkuar bizneset…</p>}
      {result && <>
        <p className="mt-4 text-sm text-muted">{countLabel(result.total, 'biznes', 'biznese')} gjithsej</p>
        {result.data.length === 0 ? <p className="panel mt-3 p-6">Nuk u gjet asnjë biznes.</p> :
          <div className="@container mt-3">
            <ul className="panel divide-y divide-line px-4.5 py-1 sm:px-6.5">
              {result.data.map((business) => <li key={business.id}
                className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 py-4 @min-[52rem]:grid-cols-[52px_minmax(0,1.15fr)_minmax(0,1.55fr)_minmax(0,.7fr)_104px_212px] @min-[52rem]:py-3">
                <ListPhoto src={business.image?.path} className="row-span-2 self-start @min-[52rem]:row-span-1" />
                <h2 className="text-[1.1875rem] leading-[1.15] font-semibold wrap-anywhere">{business.name}
                  {(business.is_demo || business.is_featured) && <span className="mt-0.5 block text-sm font-normal text-muted">{[business.is_featured && 'I veçuar', business.is_demo && 'Demo'].filter(Boolean).join(' · ')}</span>}
                </h2>
                <div className="col-start-2 col-end-4 row-start-2 flex flex-wrap gap-x-4 text-muted @min-[52rem]:contents @min-[52rem]:text-navy">
                  <span>{business.category ? <><CategoryDot category={business.category} />{business.category.name}</> : 'Pa kategori'}</span>
                  <span>{business.settlement?.name || 'Pa vendbanim'}</span>
                </div>
                <span className="col-start-3 row-start-1 @min-[52rem]:col-start-auto @min-[52rem]:row-start-auto"><StatusLabel tone={statusTones[business.status]}>{statusLabels[business.status]}</StatusLabel></span>
                <div className="col-start-2 col-end-4 flex flex-wrap gap-x-4 @min-[52rem]:col-start-auto @min-[52rem]:col-end-auto">
                  <Link href={`/admin/businesses/${business.id}`} navigate={navigate} aria-label={`Ndrysho: ${business.name}`} className="text-link">Ndrysho</Link>
                  {business.status === 'published' && <Link href={`/bizneset/${business.slug}`} navigate={navigate} aria-label={`Profili publik: ${business.name}`} className="row-action">Profili</Link>}
                  {business.status === 'draft' && <button type="button" disabled={busyId !== null} onClick={() => changeStatus(business, 'publish')} aria-label={`Publiko: ${business.name}`} className="row-action">Publiko</button>}
                  {business.status !== 'archived' && <button type="button" disabled={busyId !== null} onClick={() => changeStatus(business, 'archive')} aria-label={`Arkivo: ${business.name}`} className="row-action">Arkivo</button>}
                </div>
              </li>)}
            </ul>
          </div>}
        <ListPages result={result} onChange={(nextPage) => changeFilters(q, status, nextPage)} />
      </>}
    </AdminLayout>
  )
}
