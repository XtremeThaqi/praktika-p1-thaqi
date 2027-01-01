// imageMode: "existing" (only when editing), "business" (a photo of the business) or "upload".
export default function AdvertisementImageSection({
  editing,
  business,
  imageMode,
  onModeChange,
  photos,
  photoId,
  onPhotoChange,
  file,
  onFileChange,
  error,
}) {
  function modeChoice(mode, label, disabled = false) {
    return (
      <label className="check-row gap-2">
        <input
          type="radio"
          name="image-mode"
          checked={imageMode === mode}
          disabled={disabled}
          onChange={() => onModeChange(mode)}
        />
        {label}
      </label>
    )
  }

  return (
    <section
      aria-labelledby="image-section-title"
      className="grid gap-1 border-t border-line pt-6 [&>:not(label)]:my-2 [&>p:first-child]:mt-0"
    >
      <p id="image-section-title" className="eyebrow text-forest">
        02 — Pamja dhe vendosja
      </p>
      {editing && modeChoice('existing', 'Mbaj imazhin aktual')}
      {modeChoice('business', 'Përdor fotografinë e biznesit', photos.length === 0)}
      {imageMode === 'business' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo) => {
            const chosen = String(photoId) === String(photo.id)
            return (
              <button
                key={photo.id}
                type="button"
                aria-pressed={chosen}
                onClick={() => onPhotoChange(String(photo.id))}
                className={`rounded-xl border p-2 focus-visible:outline-2 focus-visible:outline-forest ${chosen ? 'border-forest' : 'border-line'}`}
              >
                <img
                  src={photo.path}
                  alt={photo.alt_text || 'Fotografi e biznesit'}
                  className="h-20 w-full rounded-lg object-cover"
                />
              </button>
            )
          })}
        </div>
      )}
      {business && photos.length === 0 && (
        <p className="text-sm text-muted">
          Ky biznes nuk ka fotografi të përdorshme. Ngarkoni një banner të veçantë.
        </p>
      )}
      {modeChoice('upload', 'Ngarko banner të veçantë')}
      {imageMode === 'upload' && (
        <label
          htmlFor="ad-image"
          className="block rounded-xl border border-dashed border-line p-4 text-sm"
        >
          JPG, PNG ose WebP deri në 5 MB. {file?.name || 'Zgjidhni skedarin'}
          <input
            id="ad-image"
            className="mt-2 block w-full"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => onFileChange(event.target.files?.[0] || null)}
          />
        </label>
      )}
      {error && <p className="text-sm text-red-900">{error}</p>}
    </section>
  )
}
