import { useEffect, useState } from 'react'
import ErrorBox from '../components/admin/ErrorBox'
import { adminRequest, isSessionProblem } from '../lib/admin'
import { countLabel } from '../lib/format'
import AdminLayout from './AdminLayout'

const sections = {
  categories: {
    title: 'Kategoritë',
    singular: 'kategori',
    plural: 'kategori',
    definite: 'Kategoria',
  },
  settlements: {
    title: 'Vendbanimet',
    singular: 'vendbanim',
    plural: 'vendbanime',
    definite: 'Vendbanimi',
  },
  services: {
    title: 'Shërbimet',
    singular: 'shërbim',
    plural: 'shërbime',
    definite: 'Shërbimi',
  },
}

// One page for three lists; "kind" is categories, settlements or services.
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
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setItems(null)
    setError('')
    const query = search ? `?q=${encodeURIComponent(search)}` : ''
    adminRequest(path + query)
      .then((result) => {
        if (active) setItems(result.data)
      })
      .catch((problem) => {
        if (!active) return
        if (isSessionProblem(problem)) onSessionExpired()
        else setError(problem.message)
      })
    return () => {
      active = false
    }
  }, [path, search, loadAttempt, onSessionExpired])

  function reload() {
    setLoadAttempt((attempt) => attempt + 1)
  }

  function showProblem(problem) {
    if (isSessionProblem(problem)) {
      onSessionExpired()
      return
    }
    const fieldErrors = problem.errors || {}
    setErrors(fieldErrors)
    setError(Object.keys(fieldErrors).length ? '' : problem.message)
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
      reload()
    } catch (problem) {
      showProblem(problem)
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
      reload()
    } catch (problem) {
      showProblem(problem)
    } finally {
      setBusy(false)
    }
  }

  async function deleteItem(item) {
    let body
    if (kind === 'services') {
      const answer = window.prompt(
        `Fshirja e shërbimit “${item.name}” heq lidhjen nga ${countLabel(item.businesses_count, 'biznes', 'biznese')}, pa fshirë bizneset. Shkruani emrin e saktë për ta konfirmuar:`,
        '',
      )
      if (answer === null) return
      body = JSON.stringify({ confirm_name: answer })
    } else if (
      !window.confirm(
        `A dëshironi ta fshini “${item.name}”? Kjo lejohet vetëm nëse nuk përdoret nga asnjë biznes.`,
      )
    ) {
      return
    }

    setBusy(true)
    setError('')
    setErrors({})
    setFeedback('')
    try {
      await adminRequest(`${path}/${item.id}`, { method: 'DELETE', body })
      setFeedback(`${section.definite} u fshi.`)
      reload()
    } catch (problem) {
      showProblem(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminLayout title={section.title} current={kind} navigate={navigate} onLogout={onLogout}>
      <form onSubmit={createItem} className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold text-forest">Shto {section.singular}</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 text-sm font-semibold">
            Emri
            <input
              className="field mt-2"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'create-name-error' : undefined}
              maxLength="120"
              required
            />
          </label>
          <button type="submit" className="button-primary" disabled={busy}>
            Shto
          </button>
        </div>
        {errors.name && !editingId && (
          <p id="create-name-error" className="mt-2 text-sm text-red-900">
            {errors.name[0]}
          </p>
        )}
      </form>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSearch(searchText.trim())
        }}
        className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <label className="min-w-0 flex-1 text-sm font-semibold">
          Kërko sipas emrit
          <input
            className="field mt-2"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </label>
        <button type="submit" className="button-secondary">
          Kërko
        </button>
      </form>

      {feedback && (
        <p role="status" className="success-box mt-5">
          {feedback}
        </p>
      )}
      {errors.confirm_name && (
        <p role="alert" className="error-box mt-5">
          {errors.confirm_name[0]}
        </p>
      )}
      {error && (
        <ErrorBox buttonClass="mt-2 underline" onRetry={items === null ? reload : null}>
          <p>{error}</p>
        </ErrorBox>
      )}
      {items === null && !error && (
        <p role="status" className="mt-6">
          Duke ngarkuar {section.title.toLowerCase()}…
        </p>
      )}
      {items && (
        <>
          <p className="mt-6 text-sm text-muted">
            {countLabel(items.length, section.singular, section.plural)}
            {search ? ' të gjetura' : ' gjithsej'}
          </p>
          {items.length === 0 && (
            <p className="mt-4 card p-6">Nuk u gjet asnjë {section.singular}.</p>
          )}
          <ul className="mt-4 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="card p-5">
                {editingId === item.id && (
                  <form
                    onSubmit={updateItem}
                    className="flex flex-col gap-3 sm:flex-row sm:items-end"
                  >
                    <label className="min-w-0 flex-1 text-sm font-semibold">
                      Emri
                      <input
                        className="field mt-2"
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'edit-name-error' : undefined}
                        maxLength="120"
                        required
                      />
                      {errors.name && (
                        <span id="edit-name-error" className="mt-2 block text-red-900">
                          {errors.name[0]}
                        </span>
                      )}
                    </label>
                    <button type="submit" className="button-primary" disabled={busy}>
                      Ruaj
                    </button>
                    <button
                      type="button"
                      className="button-secondary"
                      disabled={busy}
                      onClick={() => {
                        setEditingId(null)
                        setErrors({})
                        setError('')
                      }}
                    >
                      Anulo
                    </button>
                  </form>
                )}
                {editingId !== item.id && (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="break-words font-display text-lg font-semibold text-forest">
                        {item.name}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {countLabel(item.businesses_count, 'biznes', 'biznese')}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-x-4">
                      <button
                        type="button"
                        className="text-link"
                        disabled={busy}
                        onClick={() => {
                          setEditingId(item.id)
                          setEditName(item.name)
                          setErrors({})
                          setError('')
                          setFeedback('')
                        }}
                      >
                        Ndrysho
                      </button>
                      <button
                        type="button"
                        className="text-link text-red-900"
                        disabled={busy}
                        onClick={() => deleteItem(item)}
                      >
                        Fshi
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminLayout>
  )
}
