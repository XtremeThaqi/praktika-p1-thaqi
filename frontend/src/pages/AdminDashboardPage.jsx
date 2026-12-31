import { useEffect, useState } from 'react'
import Link from '../components/Link'
import { adminRequest } from '../lib/admin'
import AdminLayout from './AdminLayout'

const awning = [0, 1, 2, 3, 4, 5]
const pictures = {
  open: (
    <>
      <path d="M12 34h108v96H12z" fill="#c3d8c6" />
      <path d="M6 34h120V22H6zM88 56h22v74H88z" fill="#4d7a62" />
      <path d="M22 56h58v50H22z" fill="#e3eef2" />
      <path d="M92 62h14v34H92z" fill="#fff" opacity=".6" />
      {awning.map((stripe) => (
        <path key={stripe} d={`M${12 + stripe * 18} 50h18v12a9 9 0 0 1-18 0z`} fill={stripe % 2 ? '#fff' : '#4d7a62'} />
      ))}
    </>
  ),
  building: (
    <>
      <path d="M12 34h108v96H12z" fill="#f1dfb4" />
      <path d="M6 34h120V22H6zM88 56h22v74H88z" fill="#8a6b35" />
      <path d="M22 56h58v50H22z" fill="#e3eef2" />
      <path d="M4 130V12M66 130V12M128 130V12M0 48h132M0 90h132" stroke="#16283d" strokeWidth="3.5" />
      <path d="m4 90 62-42M66 90l62-42" stroke="#16283d" strokeWidth="2.5" />
    </>
  ),
  closed: (
    <>
      <path d="M12 34h108v96H12z" fill="#dfe5ea" />
      <path d="M6 34h120V22H6z" fill="#7d8b99" />
      <path d="M22 48h88v82H22z" fill="#b4bfc9" />
      <path d="M22 58h88M22 68h88M22 78h88M22 88h88M22 98h88M22 108h88M22 118h88" stroke="#8a97a3" strokeWidth="2.5" />
      <rect x="58" y="118" width="16" height="6" rx="3" fill="#7d8b99" />
    </>
  ),
  billboard: (
    <>
      <path d="M34 74v56M98 74v56" stroke="#46598a" strokeWidth="7" />
      <rect x="10" y="22" width="112" height="60" rx="5" fill="#46598a" />
      <rect x="18" y="30" width="96" height="44" fill="#b9c6df" />
      <path d="m30 60 18-18 14 12 12-8 24 14v8H30z" fill="#46598a" />
      <circle cx="92" cy="42" r="5" fill="#fff" />
    </>
  ),
}
const cards = [
  { key: 'published_businesses', label: 'Të publikuara', note: 'Të dukshme në katalog', href: '/admin/businesses?status=published', picture: 'open' },
  { key: 'draft_businesses', label: 'Draft', note: 'Ende pa u publikuar', href: '/admin/businesses?status=draft', picture: 'building' },
  { key: 'archived_businesses', label: 'Të arkivuara', note: 'Jo publike', href: '/admin/businesses?status=archived', picture: 'closed' },
  {
    key: 'active_advertisements',
    label: 'Reklama aktive',
    note: (stats) => `${stats.shown_advertisements} në shfaqje tani (1 për hapësirë)`,
    href: '/admin/advertisements?status=active_now',
    picture: 'billboard',
  },
]

export default function AdminDashboardPage({ navigate, onLogout, onSessionExpired }) {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    setStats(null)
    setError('')
    adminRequest('/api/admin/dashboard')
      .then((result) => { if (active) setStats(result.data) })
      .catch((problem) => {
        if (!active) return
        if (problem.status === 401 || problem.status === 403) onSessionExpired()
        else setError(problem.message)
      })
    return () => { active = false }
  }, [retry, onSessionExpired])

  return (
    <AdminLayout title="Përmbledhje" current="dashboard" navigate={navigate} onLogout={onLogout}
      action={<Link href="/admin/businesses/new" navigate={navigate} className="button-primary">Shto biznes</Link>}>
      {error && <div role="alert" className="alert-error">
        <p>{error}</p>
        <button type="button" onClick={() => setRetry((count) => count + 1)} className="button-secondary mt-4">
          Provo përsëri
        </button>
      </div>}
      {!stats && !error && <p role="status" className="text-muted">Duke ngarkuar statistikat…</p>}
      {stats && <div className="grid gap-3 sm:gap-4.5 lg:grid-cols-2">
        {cards.map((card) => <Link key={card.key} href={card.href} navigate={navigate}
          className="group panel flex min-h-35 items-end justify-between gap-3 pt-3.5 pr-4.5 pl-5 sm:min-h-47 sm:px-6.5 sm:pt-5.5">
          <span className="self-center pb-3.5 sm:pb-5.5">
            <span className="block text-[3.25rem] leading-none font-bold sm:text-[4.25rem]">{stats[card.key]}</span>
            <span className="mt-1.5 block text-xl leading-tight font-semibold underline-offset-4 group-hover:underline">{card.label}</span>
            <span className="mt-0.5 block text-base leading-snug text-muted">{typeof card.note === 'function' ? card.note(stats) : card.note}</span>
          </span>
          <svg viewBox="0 0 132 130" fill="none" className="w-27 shrink-0 sm:w-33" aria-hidden="true">{pictures[card.picture]}</svg>
        </Link>)}
      </div>}
    </AdminLayout>
  )
}
