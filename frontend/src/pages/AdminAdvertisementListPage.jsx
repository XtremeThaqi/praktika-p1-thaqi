import { useEffect, useState } from 'react'
import Link from '../components/Link'
import ListPages from '../components/ListPages'
import ListPhoto from '../components/ListPhoto'
import ListSearch from '../components/ListSearch'
import StatusLabel from '../components/StatusLabel'
import { adminRequest } from '../lib/admin'
import AdminLayout from './AdminLayout'
import { countLabel } from '../lib/format'

export const placementLabels = {
  home_banner: 'Banner në ballinë',
  results_sidebar: 'Pranë rezultateve',
}
export const statusLabels = {
  active_now: 'Aktive',
  scheduled: 'E planifikuar',
  expired: 'E skaduar',
  disabled: 'E çaktivizuar',
  unpublished_business: 'Biznesi jo i publikuar',
}

export const statusTones = {
  active_now: 'green',
  scheduled: 'yellow',
  expired: 'grey',
  disabled: 'grey',
  unpublished_business: 'yellow',
}

export default function AdminAdvertisementListPage({ search, navigate, onLogout, onSessionExpired }) {
  const params = new URLSearchParams(search)
  const q = params.get('q') || ''
  const placement = params.get('placement') || ''
  const status = params.get('status') || ''
  const [query, setQuery] = useState(q)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => { setQuery(q) }, [q])
  useEffect(() => {
    let active = true
    setResult(null)
    setError('')
    adminRequest('/api/admin/advertisements' + search)
      .then((data) => { if (active) setResult(data) })
      .catch((problem) => {
        if (!active) return
        if ([401, 403].includes(problem.status)) onSessionExpired()
        else setError(problem.message)
      })
    return () => { active = false }
  }, [search, retry, onSessionExpired])

  function changeFilters(nextQuery, nextPlacement, nextStatus, nextPage = 1) {
    const next = new URLSearchParams()
    if (nextQuery.trim()) next.set('q', nextQuery.trim())
    if (nextPlacement) next.set('placement', nextPlacement)
    if (nextStatus) next.set('status', nextStatus)
    if (nextPage > 1) next.set('page', String(nextPage))
    navigate('/admin/advertisements' + (next.size ? '?' + next : ''))
  }

  async function changeState(advertisement, action) {
    const deleting = action === 'delete'
    const message = deleting
      ? `A dëshironi ta fshini reklamën #${advertisement.id} të biznesit “${advertisement.business.name}”? Biznesi nuk fshihet.`
      : `A dëshironi ta ${advertisement.is_active ? 'çaktivizoni' : 'aktivizoni'} reklamën #${advertisement.id} të biznesit “${advertisement.business.name}”?`
    if (!window.confirm(message)) return
    setBusyId(advertisement.id)
    setError('')
    try {
      await adminRequest(`/api/admin/advertisements/${advertisement.id}${deleting ? '' : '/toggle'}`, {
        method: deleting ? 'DELETE' : 'PATCH',
        ...(!deleting && { body: JSON.stringify({ is_active: !advertisement.is_active }) }),
      })
      setRetry((value) => value + 1)
    } catch (problem) {
      if ([401, 403].includes(problem.status)) onSessionExpired()
      else setError(Object.values(problem.errors || {}).flat().join(' ') || problem.message)
    } finally {
      setBusyId(null)
    }
  }

  return <AdminLayout title="Reklamat" current="advertisements" navigate={navigate} onLogout={onLogout}
    action={<Link href="/admin/advertisements/new" navigate={navigate} className="button-primary">Shto reklamë</Link>}>
    <form className="flex flex-wrap gap-3"
      onSubmit={(event) => { event.preventDefault(); changeFilters(query, placement, status) }}>
      <ListSearch label="Kërko biznesin" value={query} onChange={setQuery} />
      <select aria-label="Pozicioni" className="field w-full sm:w-50" value={placement} onChange={(event) => changeFilters(query, event.target.value, status)}>
        <option value="">Të gjitha pozicionet</option>{Object.entries(placementLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <select aria-label="Gjendja" className="field w-auto min-w-0 flex-1 sm:w-45 sm:flex-none" value={status} onChange={(event) => changeFilters(query, placement, event.target.value)}>
        <option value="">Të gjitha</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button type="submit" className="button-secondary min-h-12.5">Kërko</button>
    </form>
    {error && <div role="alert" className="alert-error mt-5">
      {error} {!result && <button type="button" className="font-semibold underline" onClick={() => setRetry((value) => value + 1)}>Provo përsëri</button>}
    </div>}
    {!result && !error && <p role="status" className="mt-6">Duke ngarkuar reklamat…</p>}
    {result && <>
      <p className="mt-4 text-sm text-muted">{countLabel(result.total, 'reklamë', 'reklama')} gjithsej</p>
      {result.data.length === 0 ? <p className="panel mt-3 p-6">Nuk u gjet asnjë reklamë.</p> :
        <div className="@container mt-3">
          <ul className="panel divide-y divide-line px-4.5 py-1 sm:px-6.5">
            {result.data.map((ad) => <li key={ad.id}
              className="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 py-4 @min-[52rem]:grid-cols-[84px_minmax(0,1fr)_minmax(0,1.25fr)_136px_212px] @min-[52rem]:py-3">
              <ListPhoto src={ad.image_path} className="row-span-2 self-start @min-[52rem]:row-span-1 @min-[52rem]:self-center" />
              <h2 className="text-[1.1875rem] leading-[1.15] font-semibold wrap-anywhere">{ad.business.name}
                {ad.business.status !== 'published' && <span className="mt-0.5 block text-sm font-normal text-danger">Biznesi nuk është i publikuar</span>}
              </h2>
              <div className="col-start-2 leading-snug @min-[52rem]:col-start-auto">
                {placementLabels[ad.placement]}
                <p className="text-sm text-muted">
                  <span className="whitespace-nowrap">{ad.starts_at_local.replace('T', ' ')}</span> – <span className="whitespace-nowrap">{ad.ends_at_local.replace('T', ' ')}</span>
                </p>
                <p className="text-sm text-muted">Prioriteti: {ad.priority}</p>
              </div>
              <span className="col-start-2 @min-[52rem]:col-start-auto"><StatusLabel tone={statusTones[ad.status]}>{statusLabels[ad.status]}</StatusLabel></span>
              <div className="col-start-2 flex flex-wrap gap-x-4 @min-[52rem]:col-start-auto">
                <Link href={`/admin/advertisements/${ad.id}`} navigate={navigate} aria-label={`Ndrysho reklamën: ${ad.business.name}`} className="text-link">Ndrysho</Link>
                <button type="button" disabled={busyId !== null} aria-label={`${ad.is_active ? 'Çaktivizo' : 'Aktivizo'} reklamën: ${ad.business.name}`} className="row-action" onClick={() => changeState(ad, 'toggle')}>{ad.is_active ? 'Çaktivizo' : 'Aktivizo'}</button>
                <button type="button" disabled={busyId !== null} aria-label={`Fshi reklamën: ${ad.business.name}`} className="row-action" onClick={() => changeState(ad, 'delete')}>Fshi</button>
              </div>
            </li>)}
          </ul>
        </div>}
      <ListPages result={result} onChange={(nextPage) => changeFilters(q, placement, status, nextPage)} />
    </>}
  </AdminLayout>
}
