import { emptyBusinessForm } from '../../lib/businessForm'
import { socialLabel } from '../../lib/format'
import { useFileUrl } from '../../lib/useFileUrl'
import { FieldError, RequiredMark, TextField, fieldAttributes } from './BusinessField'
import FormSection from './FormSection'

export default function BusinessMediaSection({
  open,
  onToggle,
  images,
  onRemoveImage,
  newImage,
  onNewImageChange,
  onClearFile,
  socialOpen,
  onToggleSocial,
  ...fieldProps
}) {
  const { form, errors, onChange } = fieldProps
  const { file } = newImage

  return (
    <FormSection name="media" title="04 — Media dhe lidhje shtesë" open={open} onToggle={onToggle}>
      {images.length > 0 && (
        <ul className="space-y-3">
          {images.map((image) => (
            <li key={image.id} className="flex items-center gap-3">
              <img
                src={image.path}
                alt={image.alt_text}
                className="size-16 rounded-lg object-cover"
              />
              <span className="min-w-0 flex-1 text-sm">{image.alt_text}</span>
              <button
                type="button"
                onClick={() => onRemoveImage(image)}
                className="min-h-11 text-sm font-semibold text-red-900 underline"
              >
                Hiq
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Imazh i ri (opsional)
          <input
            key={newImage.inputKey}
            {...fieldAttributes('image', errors.image)}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => onNewImageChange({ file: event.target.files[0] || null })}
          />
          <span className="mt-1 block text-xs font-normal text-muted">
            JPG, PNG ose WebP · maksimumi 5 MB.
          </span>
          <FieldError field="image" messages={errors.image} />
        </label>
        <label className="text-sm font-semibold">
          Lloji i imazhit
          <select
            {...fieldAttributes('kind', errors.kind)}
            value={newImage.kind}
            onChange={(event) => onNewImageChange({ kind: event.target.value })}
          >
            <option value="gallery">Fotografi</option>
            <option value="logo">Logo</option>
          </select>
          <FieldError field="kind" messages={errors.kind} />
        </label>
        {file && <ChosenFile file={file} onClear={onClearFile} />}
        <label className="sm:col-span-2 text-sm font-semibold">
          Përshkrimi alternativ{' '}
          {file ? (
            <RequiredMark />
          ) : (
            <span className="font-normal text-muted">(kur ngarkohet imazh)</span>
          )}
          <input
            {...fieldAttributes('alt_text', errors.alt_text)}
            aria-required={Boolean(file)}
            value={newImage.altText}
            onChange={(event) => onNewImageChange({ altText: event.target.value })}
          />
          <FieldError field="alt_text" messages={errors.alt_text} />
        </label>
        <TextField field="website" label="Website" type="url" {...fieldProps} />
        <TextField field="email" label="Emaili" type="email" {...fieldProps} />
      </div>
      <button
        type="button"
        className="mt-4 min-h-11 font-semibold text-forest underline"
        aria-expanded={socialOpen}
        aria-controls="social-links"
        onClick={onToggleSocial}
      >
        Rrjetet sociale (opsionale) {socialOpen ? '−' : '+'}
      </button>
      {socialOpen && (
        <div id="social-links" className="mt-3 grid gap-4 sm:grid-cols-2">
          {Object.keys(emptyBusinessForm.social_links).map((network) => {
            const field = `social_links-${network}`
            const messages = errors[`social_links.${network}`]
            return (
              <label key={network} className="text-sm font-semibold">
                {socialLabel(network)}
                <input
                  {...fieldAttributes(field, messages)}
                  type="url"
                  value={form.social_links[network] || ''}
                  onChange={(event) =>
                    onChange('social_links', {
                      ...form.social_links,
                      [network]: event.target.value,
                    })
                  }
                />
                <FieldError field={field} messages={messages} />
              </label>
            )
          })}
        </div>
      )}
    </FormSection>
  )
}

function ChosenFile({ file, onClear }) {
  const previewUrl = useFileUrl(file)

  return (
    <div className="sm:col-span-2 flex flex-wrap items-center gap-3 rounded-xl bg-paper p-3">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Pamje paraprake e imazhit të zgjedhur"
          className="size-20 rounded-lg object-cover"
        />
      )}
      <p className="min-w-0 flex-1 break-all text-sm">
        {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
      </p>
      <button type="button" className="min-h-11 font-semibold underline" onClick={onClear}>
        Hiq zgjedhjen
      </button>
    </div>
  )
}
