import FormField from './FormField'

export default function AdvertisementTimeSection({ form, onChange, startError, endError }) {
  return (
    <section
      aria-labelledby="schedule-section-title"
      className="grid gap-4 border-t border-line pt-6"
    >
      <div>
        <p id="schedule-section-title" className="eyebrow text-forest">
          03 — Kohëzgjatja
        </p>
        <p className="mt-1 text-sm text-muted">
          Reklama shfaqet vetëm kur është e aktivizuar, biznesi është i publikuar dhe data aktuale
          është brenda intervalit të caktuar. Orët janë sipas Lipjanit.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Fillimi *" error={startError}>
          <input
            className="field mt-2 min-w-0"
            type="datetime-local"
            value={form.starts_at_local}
            required
            onChange={(event) => onChange('starts_at_local', event.target.value)}
            aria-invalid={Boolean(startError)}
          />
        </FormField>
        <FormField label="Mbarimi *" error={endError}>
          <input
            className="field mt-2 min-w-0"
            type="datetime-local"
            value={form.ends_at_local}
            required
            onChange={(event) => onChange('ends_at_local', event.target.value)}
            aria-invalid={Boolean(endError)}
          />
        </FormField>
      </div>
      <label className="check-row font-semibold">
        <input
          type="checkbox"
          checked={form.is_active}
          onChange={(event) => onChange('is_active', event.target.checked)}
        />
        Aktivizo reklamën
      </label>
    </section>
  )
}
