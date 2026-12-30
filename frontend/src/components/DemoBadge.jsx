export default function DemoBadge({ className = '' }) {
  return (
    <span
      title="Profil demonstrues me të dhëna të simuluara"
      className={`inline-flex shrink-0 items-center rounded-full border border-line-strong bg-white px-2.5 py-px text-[13px] font-medium text-muted ${className}`}
    >
      Demo
      <span className="sr-only">: profil demonstrues me të dhëna të simuluara</span>
    </span>
  )
}
