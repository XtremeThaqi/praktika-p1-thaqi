import FormField from './FormField'

export default function AdvertisementMoreSettings({
  form,
  onChange,
  errors,
  altText,
  automaticAltText,
  onAltTextChange,
  useExternal,
  onUseExternalChange,
}) {
  const altLabel = (
    <>
      Përshkrimi i imazhit{' '}
      <span className="font-normal text-muted">(plotësohet automatikisht)</span>
    </>
  )

  return (
    <details className="rounded-2xl border border-line bg-paper p-4">
      <summary className="flex min-h-11 items-center font-semibold">Cilësime shtesë</summary>
      <div className="mt-4 grid gap-4">
        <FormField label={altLabel} error={errors.alt_text?.[0]}>
          <input
            className="field mt-2"
            value={altText}
            placeholder={automaticAltText}
            maxLength="255"
            onChange={(event) => onAltTextChange(event.target.value)}
            aria-invalid={Boolean(errors.alt_text)}
          />
        </FormField>
        <p className="text-sm text-muted">
          Kur vizitori klikon reklamën, hapet profili i biznesit.
        </p>
        <label className="check-row font-semibold">
          <input
            type="checkbox"
            checked={useExternal}
            onChange={(event) => onUseExternalChange(event.target.checked)}
          />
          Çoje vizitorin në një faqe tjetër
        </label>
        {useExternal && (
          <FormField label="Adresa e faqes" error={errors.destination?.[0]}>
            <input
              className="field mt-2"
              type="url"
              value={form.destination}
              required
              onChange={(event) => onChange('destination', event.target.value)}
              aria-invalid={Boolean(errors.destination)}
            />
          </FormField>
        )}
        <FormField label="Prioriteti" error={errors.priority?.[0]}>
          <input
            className="field mt-2"
            type="number"
            min="0"
            max="65535"
            step="1"
            value={form.priority}
            required
            onChange={(event) => onChange('priority', event.target.value)}
            aria-invalid={Boolean(errors.priority)}
          />
        </FormField>
        <p className="text-xs text-muted">
          Kur disa reklama janë aktive në të njëjtin pozicion, shfaqet ajo me prioritetin më të
          lartë.
        </p>
      </div>
    </details>
  )
}
