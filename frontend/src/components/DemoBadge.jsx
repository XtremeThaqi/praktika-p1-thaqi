export default function DemoBadge({ className = '' }) {
  return (
    <span
      title="Profil demonstrues me të dhëna të simuluara"
      className={`inline-flex items-center rounded-full border border-amber/70 bg-amber/25 px-2.5 py-0.5 text-xs font-semibold text-forest ${className}`}
    >
      Demo
      <span className="sr-only">: profil demonstrues me të dhëna të simuluara</span>
    </span>
  )
}
