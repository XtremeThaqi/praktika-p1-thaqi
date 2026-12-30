import { useEffect, useState } from 'react'
import AdminLayout from './AdminLayout'
import CategoryDot from '../components/CategoryDot'
import ListSearch from '../components/ListSearch'
import { adminRequest } from '../lib/admin'
import { countLabel } from '../lib/format'

const sections = {
  categories: {
    title: 'Kategoritë',
    singular: 'kategori',
    plural: 'kategori',
    definite: 'Kategoria',
    newName: 'Emri i kategorisë së re',
  },
  settlements: {
    title: 'Vendbanimet',
    singular: 'vendbanim',
    plural: 'vendbanime',
    definite: 'Vendbanimi',
    newName: 'Emri i vendbanimit të ri',
  },
  services: {
    title: 'Shërbimet',
    singular: 'shërbim',
    plural: 'shërbime',
    definite: 'Shërbimi',
    newName: 'Emri i shërbimit të ri',
  },
}

export default function AdminTaxonomyPage({ kind, navigate, onLogout, onSessionExpired }) {
  const section = sections[kind]
  const path = `/api/admin/${kind}`
  const [items, setItems] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [search, setSearch] = useState('')
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    setItems(null)
    setError('')
    const query = search ? `?q=${encodeURIComponent(search)}` : ''
    adminRequest(path + query)
      .then((result) => { if (active) setItems(result.data) })
      .catch((problem) => {
        if (!active) return
        if (problem.status === 401 || problem.status === 403) onSessionExpired()
        else setError(problem.message)
      })
    return () => { active = false }
  }, [path, search, retry, onSessionExpired])

  function reportError(problem) {
    if (problem.status === 401 || problem.status === 403) {
      onSessionExpired()
      return
    }
    setErrors(problem.errors || {})
    setError(Object.keys(problem.errors || {}).length ? '' : problem.message)
  }

  async function createItem(event) {
    event.preventDefault()
    setEditingId(null)
    setBusy(true)
    setError('')
    setErrors({})
    setFeedback('')
    try {
      await adminRequest(path, { method: 'POST', body: JSON.stringify({ name }) })
      setName('')
      setSearchText('')
      setSearch('')
      setFeedback(`${section.definite} u shtua.`)
      setRetry((count) => count + 1)
    } catch (problem) {
      reportError(problem)
    } finally {
      setBusy(false)
    }
  }

  async function updateItem(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setErrors({})
    setFeedback('')
    try {
      await adminRequest(`${path}/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editName }),
      })
      setEditingId(null)
      setFeedback('Emri u përditësua.')
      setRetry((count) => count + 1)
    } catch (problem) {
      reportError(problem)
    } finally {
      setBusy(false)
    }
  }

  async function deleteItem(item) {
    let body
    if (kind === 'services') {
      const answer = window.prompt(
        `Fshirja e shërbimit “${item.name}” heq lidhjen nga ${item.businesses_count} ${item.businesses_count === 1 ? 'biznes' : 'biznese'}, pa fshirë bizneset. Shkruani emrin e saktë për ta konfirmuar:`,
        ''
      )
      if (answer === null) return
      body = JSON.stringify({ confirm_name: answer })
    } else if (!window.confirm(`A dëshironi ta fshini “${item.name}”? Kjo lejohet vetëm nëse nuk përdoret nga asnjë biznes.`)) {
      return
    }

    setBusy(true)
    setError('')
    setErrors({})
    setFeedback('')
    try {
      await adminRequest(`${path}/${item.id}`, { method: 'DELETE', body })
      setFeedback(`${section.definite} u fshi.`)
      setRetry((count) => count + 1)
    } catch (problem) {
      reportError(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminLayout title={section.title} current={kind} navigate={navigate} onLogout={onLogout}>
      <form onSubmit={createItem}>
        <div className="flex gap-3">
          <label className="min-w-0 flex-1">
            <span className="sr-only">{section.newName}</span>
            <input className={`field ${errors.name && !editingId ? 'border-danger' : ''}`} placeholder={section.newName} value={name} onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(errors.name && !editingId)} aria-describedby={errors.name && !editingId ? 'create-name-error' : undefined}
              maxLength="120" required />
          </label>
          <button type="submit" className="button-primary" disabled={busy}>Shto</button>
        </div>
        {errors.name && !editingId && <p id="create-name-error" className="mt-1.5 font-medium text-danger">{errors.name[0]}</p>}
      </form>

      <form onSubmit={(event) => { event.preventDefault(); setSearch(searchText.trim()) }}
        className="mt-4 flex gap-3">
        <ListSearch label="Kërko sipas emrit" value={searchText} onChange={setSearchText} />
        <button type="submit" className="button-secondary min-h-12.5">Kërko</button>
      </form>

      {feedback && <p role="status" className="alert-success mt-5">{feedback}</p>}
      {errors.confirm_name && <p role="alert" className="alert-error mt-5">
        {errors.confirm_name[0]}
      </p>}
      {error && <div role="alert" className="alert-error mt-5">
        <p>{error}</p>
        {items === null && <button type="button" className="mt-2 font-semibold underline" onClick={() => setRetry((count) => count + 1)}>Provo përsëri</button>}
      </div>}
      {items === null && !error && <p role="status" className="mt-6">Duke ngarkuar {section.title.toLowerCase()}…</p>}
      {items && <>
        <p className="mt-4 text-sm text-muted">{countLabel(items.length, section.singular, section.plural)}{search ? ' të gjetura' : ' gjithsej'}</p>
        {items.length === 0 && <p className="panel mt-3 p-6">Nuk u gjet asnjë {section.singular}.</p>}
        {items.length > 0 && <ul className="panel mt-3 divide-y divide-line px-4.5 py-1 sm:px-6.5">
          {items.map((item) => <li key={item.id} className="py-2.5">
            {editingId === item.id ? (
              <form onSubmit={updateItem} className="flex flex-wrap items-start gap-3 py-1.5">
                <label className="w-full min-w-0 sm:w-auto sm:flex-1">
                  <span className="sr-only">Emri</span>
                  <input autoFocus className={`field ${errors.name ? 'border-danger' : ''}`} value={editName} onChange={(event) => setEditName(event.target.value)}
                    aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'edit-name-error' : undefined}
                    maxLength="120" required />
                  {errors.name && <span id="edit-name-error" className="mt-1.5 block font-medium text-danger">{errors.name[0]}</span>}
                </label>
                <button type="submit" className="button-dark" disabled={busy}>Ruaj</button>
                <button type="button" className="button-secondary" disabled={busy} onClick={() => { setEditingId(null); setErrors({}); setError('') }}>Anulo</button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-[1.1875rem] leading-tight font-semibold wrap-anywhere">
                    {kind === 'categories' && <CategoryDot category={item} />}{item.name}
                  </h2>
                  <p className="text-sm text-muted">{countLabel(item.businesses_count, 'biznes', 'biznese')}</p>
                </div>
                <div className="flex shrink-0 gap-x-5">
                  <button type="button" className="text-link" disabled={busy} aria-label={`Ndrysho: ${item.name}`}
                    onClick={() => { setEditingId(item.id); setEditName(item.name); setErrors({}); setError(''); setFeedback('') }}>Ndrysho</button>
                  <button type="button" className="row-action" disabled={busy} aria-label={`Fshi: ${item.name}`}
                    onClick={() => deleteItem(item)}>Fshi</button>
                </div>
              </div>
            )}
          </li>)}
        </ul>}
      </>}
    </AdminLayout>
  )
}
