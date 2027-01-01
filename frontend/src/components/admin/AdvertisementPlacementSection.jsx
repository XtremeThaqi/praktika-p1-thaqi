import { placementLabels } from '../../lib/advertisementLabels'

const placementDetails = {
  home_banner: { symbol: '▰', note: 'Ballina kryesore' },
  results_sidebar: { symbol: '▤', note: 'Pranë listës së rezultateve' },
}

export default function AdvertisementPlacementSection({ placement, onChange, error }) {
  return (
    <fieldset className="grid gap-3" aria-labelledby="placement-section-title">
      <legend id="placement-section-title" className="font-semibold">
        Vendosja
      </legend>
      <p className="mt-1 text-sm text-muted">Zgjidhni hapësirën ku do të shfaqet reklama.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(placementLabels).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-forest ${placement === value ? 'border-forest bg-mist shadow-sm' : 'border-line bg-paper'}`}
            aria-pressed={placement === value}
            onClick={() => onChange(value)}
          >
            <span
              className="flex size-10 items-center justify-center rounded-xl bg-forest text-xl text-amber"
              aria-hidden="true"
            >
              {placementDetails[value].symbol}
            </span>
            <span className="mt-3 block font-semibold">{label}</span>
            <span className="mt-1 block text-xs text-muted">{placementDetails[value].note}</span>
          </button>
        ))}
      </div>
      {error && <span className="text-sm text-red-900">{error}</span>}
    </fieldset>
  )
}
