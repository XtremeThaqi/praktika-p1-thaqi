import { useEffect, useState } from 'react'
import ErrorBox from '../components/admin/ErrorBox'
import { adminRequest, isSessionProblem } from '../lib/admin'
import AdminLayout from './AdminLayout'

const cards = [
  { key: 'published_businesses', label: 'Biznese të publikuara', note: 'Të dukshme në katalog' },
  { key: 'draft_businesses', label: 'Biznese draft', note: 'Të ruajtura, ende pa u publikuar' },
  { key: 'archived_businesses', label: 'Biznese të arkivuara', note: 'Të ruajtura, jo publike' },
  {
    key: 'active_advertisements',
    label: 'Reklama aktive',
    note: (stats) => `${stats.shown_advertisements} në shfaqje tani (1 për hapësirë)`,
  },
]

export default function AdminDashboardPage({ navigate, onLogout, onSessionExpired }) {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setStats(null)
    setError('')
    adminRequest('/api/admin/dashboard')
      .then((result) => {
        if (active) setStats(result.data)
      })
      .catch((problem) => {
        if (!active) return
        if (isSessionProblem(problem)) onSessionExpired()
        else setError(problem.message)
      })
    return () => {
      active = false
    }
  }, [loadAttempt, onSessionExpired])

  return (
    <AdminLayout title="Përmbledhje" current="dashboard" navigate={navigate} onLogout={onLogout}>
      {error && (
        <ErrorBox
          className="rounded-2xl p-5"
          buttonClass="button-secondary mt-4"
          onRetry={() => setLoadAttempt(loadAttempt + 1)}
        >
          <p>{error}</p>
        </ErrorBox>
      )}
      {!stats && !error && (
        <p role="status" className="text-muted">
          Duke ngarkuar statistikat…
        </p>
      )}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((card) => (
            <section key={card.key} className="card p-6 shadow-sm">
              <p className="text-sm font-semibold text-muted">{card.label}</p>
              <p className="mt-4 font-display text-5xl text-forest">{stats[card.key]}</p>
              <p className="mt-3 text-xs leading-5 text-muted">
                {typeof card.note === 'function' ? card.note(stats) : card.note}
              </p>
            </section>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
