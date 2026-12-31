import { useEffect, useState } from 'react'
import Link from '../components/Link'
import StatusLabel from '../components/StatusLabel'
import { AdvertisementCard } from '../components/Advertisement'
import { adminRequest } from '../lib/admin'
import AdminLayout from './AdminLayout'
import { placementLabels, statusLabels, statusTones } from './AdminAdvertisementListPage'
import { previewAdvertisementDestination } from '../lib/advertisementDestination'
import { advertisementAltText } from '../lib/advertisementImage'
import { saveAdvertisementEditWithImage } from '../lib/advertisementSave'

const emptyForm = {
  business_id: '', placement: 'home_banner', alt_text: '', destination: '',
  starts_at_local: '', ends_at_local: '', priority: 0, is_active: false,
}

const businessStatusLabels = {
  published: 'I publikuar',
  draft: 'Draft',
  archived: 'I arkivuar',
}

export default function AdminAdvertisementFormPage({ id, navigate, onLogout, onSessionExpired }) {
  const [form, setForm] = useState(emptyForm)
  const [businesses, setBusinesses] = useState(null)
  const [selectedBusiness, setSelectedBusiness] = useState(null)
  const [useExternal, setUseExternal] = useState(false)
  const [altTouched, setAltTouched] = useState(false)
  const [businessQuery, setBusinessQuery] = useState('')
  const [selectorOpen, setSelectorOpen] = useState(false)
  const [photos, setPhotos] = useState([])
  const [photoId, setPhotoId] = useState('')
  const [imageMode, setImageMode] = useState(id ? 'existing' : 'business')
  const [businessDetail, setBusinessDetail] = useState(null)
  const [image, setImage] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [imageFailed, setImageFailed] = useState(false)
  const [storedImage, setStoredImage] = useState('')
  const [status, setStatus] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(Boolean(id))
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!image) { setPreviewUrl(''); return undefined }
    const url = URL.createObjectURL(image)
    setPreviewUrl(url)
    setImageFailed(false)
    return () => URL.revokeObjectURL(url)
  }, [image])

  useEffect(() => { setImageFailed(false) }, [photoId, imageMode])

  useEffect(() => {
    if (!id) return undefined
    let active = true
    setLoading(true)
    setError('')
    adminRequest(`/api/admin/advertisements/${id}`)
      .then(({ data }) => {
        if (!active) return
        setForm({
          business_id: data.business.id, placement: data.placement, alt_text: data.alt_text,
          destination: data.destination, starts_at_local: data.starts_at_local,
          ends_at_local: data.ends_at_local, priority: data.priority, is_active: data.is_active,
        })
        setSelectedBusiness(data.business)
        setUseExternal(Boolean(data.destination))
        setStoredImage(data.image_path)
        setImageMode('existing')
        setStatus(data.status)
        setLoading(false)
      })
      .catch((problem) => {
        if (!active) return
        if ([401, 403].includes(problem.status)) onSessionExpired()
        else { setError(problem.message); setLoading(false) }
      })
    return () => { active = false }
  }, [id, retry, onSessionExpired])

  useEffect(() => {
    let active = true
    setSearching(true)
    const query = businessQuery.trim()
    if (!selectorOpen) { setSearching(false); return undefined }
    adminRequest('/api/admin/businesses' + (query ? `?q=${encodeURIComponent(query)}` : ''))
      .then((result) => {
        if (active) { setBusinesses(result.data); setSearching(false) }
      })
      .catch((problem) => {
        if (!active) return
        setSearching(false)
        if ([401, 403].includes(problem.status)) onSessionExpired()
        else setError(problem.message)
      })
    return () => { active = false }
  }, [businessQuery, selectorOpen, retry, onSessionExpired])

  useEffect(() => {
    if (!form.business_id) { setPhotos([]); setBusinessDetail(null); return undefined }
    let active = true
    adminRequest(`/api/admin/businesses/${form.business_id}`)
      .then(({ data }) => {
        if (!active) return
        setBusinessDetail(data)
        const available = (data.images || []).filter((photo) => photo.kind === 'gallery')
        setPhotos(available)
        setPhotoId((current) => current && available.some((photo) => String(photo.id) === String(current)) ? current : String(available[0]?.id || ''))
        if (!id && !available.length) setImageMode('upload')
      })
      .catch((problem) => { if (active) report(problem) })
    return () => { active = false }
  }, [form.business_id, id])

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFeedback('')
  }

  function report(problem) {
    if ([401, 403].includes(problem.status)) { onSessionExpired(); return }
    setErrors(problem.errors || {})
    setError(Object.keys(problem.errors || {}).length ? '' : problem.message)
  }

  async function save(event) {
    event.preventDefault()
    if (saving) return
    let replacingImage = false
    setSaving(true)
    setErrors({})
    setError('')
    setFeedback('')
    try {
      const chosenPhoto = photos.find((photo) => String(photo.id) === String(photoId))
      const altText = (altTouched || (id && imageMode === 'existing')) && form.alt_text.trim()
        ? form.alt_text.trim() : advertisementAltText(selected?.name, imageMode, chosenPhoto?.alt_text)
      const payload = { ...form, alt_text: altText }
      const needsImage = !id || imageMode !== 'existing'
      if (!form.business_id) { setErrors({ business_id: ['Zgjidhni biznesin.'] }); return }
      if (needsImage && !(imageMode === 'business' && photoId) && !(imageMode === 'upload' && image)) {
        setErrors({ image: ['Zgjidhni një fotografi të biznesit ose ngarkoni një banner.'] })
        return
      }
      if (id) {
        replacingImage = needsImage
        if (needsImage) {
          await saveAdvertisementEditWithImage(adminRequest, id, payload, imageMode, image, photoId)
        } else {
          await adminRequest(`/api/admin/advertisements/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
        }
      } else {
        const body = new FormData()
        Object.entries(payload).forEach(([key, value]) => body.set(key, key === 'is_active' ? (value ? '1' : '0') : String(value)))
        if (imageMode === 'upload' && image) body.set('image', image)
        if (imageMode === 'business' && photoId) body.set('business_image_id', photoId)
        await adminRequest('/api/admin/advertisements', { method: 'POST', body })
      }
      navigate('/admin/advertisements')
    } catch (problem) {
      report(problem)
      if (replacingImage && ![401, 403].includes(problem.status)) {
        setError(problem.status === 422
          ? 'Ndryshimet nuk u ruajtën. Reklama dhe imazhi ekzistues mbetën të pandryshuar.'
          : 'Ruajtja nuk u konfirmua. Kontrolloni reklamën para se të provoni përsëri.')
      }
    } finally {
      setSaving(false)
    }
  }

  const businessOptions = businesses || []
  const selected = businessOptions.find((business) => String(business.id) === String(form.business_id))
    || (String(selectedBusiness?.id) === String(form.business_id) ? selectedBusiness : null)
  const chosenPhoto = photos.find((photo) => String(photo.id) === String(photoId))
  const visibleImage = imageMode === 'business' ? chosenPhoto?.path : imageMode === 'upload' ? previewUrl : storedImage
  const previewAlt = (altTouched || (id && imageMode === 'existing')) && form.alt_text.trim()
    ? form.alt_text.trim() : advertisementAltText(selected?.name, imageMode, chosenPhoto?.alt_text)
  const fieldError = (field) => errors[field]?.[0]

  const statusText = status ? statusLabels[status] || 'Në pritje të publikimit' : 'Reklamë e re'
  const placementText = placementLabels[form.placement]
  const selectedName = selected?.name || 'Emri i biznesit'
  const effectiveDestination = previewAdvertisementDestination(form.destination, selected)
  const internalDestination = effectiveDestination.startsWith('/bizneset/')
  const externalDestination = /^https?:\/\//i.test(effectiveDestination)

  function chooseBusiness(business) {
    const changed = String(form.business_id) !== String(business.id)
    change('business_id', business.id)
    setSelectedBusiness(business)
    setSelectorOpen(false)
    setBusinessQuery('')
    if (changed) {
      setImageMode('business')
      setPhotoId('')
      setPhotos([])
      setImage(null)
      change('alt_text', '')
      setAltTouched(false)
    }
  }

  return <AdminLayout title={id ? 'Ndrysho reklamën' : 'Shto reklamë'} current="advertisements" navigate={navigate} onLogout={onLogout}>
    <Link href="/admin/advertisements" navigate={navigate} className="text-link">← Kthehu te reklamat</Link>
    {error && <div role="alert" className="alert-error mt-5">
      {error} {id && loading && <button type="button" className="font-semibold underline" onClick={() => setRetry((value) => value + 1)}>Provo përsëri</button>}
    </div>}
    {feedback && <p role="status" className="alert-success mt-5">{feedback}</p>}
    {loading ? <p role="status" className="mt-6">Duke ngarkuar reklamën…</p> : <>
      <form onSubmit={save} className="mt-4 grid gap-7 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="panel grid min-w-0 gap-6 p-5 sm:px-8.5 sm:py-7.5">
          <section aria-labelledby="business-section-title" className="grid gap-4">
            <h2 id="business-section-title" className="form-title">Biznesi</h2>
            {selected && <p className="rounded-2xl bg-sky-light p-4 font-semibold">{selected.name} · {businessStatusLabels[selected.status] || 'Gjendje e panjohur'}</p>}
            <button type="button" className="button-secondary w-fit" aria-expanded={selectorOpen} aria-controls="business-choices" onClick={() => setSelectorOpen((open) => !open)}>{selected ? 'Ndrysho biznesin' : 'Zgjidh biznesin'}</button>
            {selectorOpen && <div id="business-choices" className="rounded-2xl border border-line p-4">
              <label htmlFor="business-search" className="font-semibold">Emri i biznesit</label>
              <input id="business-search" autoFocus className="field mt-1.5" value={businessQuery} onChange={(event) => setBusinessQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'ArrowDown') { event.preventDefault(); document.querySelector('#business-choices [role="option"]')?.focus() } }} placeholder="Shkruani emrin…" />
              {searching ? <p role="status" className="mt-3">Duke kërkuar…</p> : businessOptions.length ? <div className="mt-3 max-h-52 overflow-y-auto p-1.5" role="listbox" aria-label="Bizneset e gjetura">{businessOptions.map((business) => <button key={business.id} type="button" role="option" aria-selected={String(form.business_id) === String(business.id)} className="block min-h-11 w-full rounded-lg px-3 py-2 text-left hover:bg-sky-light" onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); const next = event.key === 'ArrowDown' ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling; next?.focus() } }} onClick={() => chooseBusiness(business)}>{business.name} · {businessStatusLabels[business.status] || 'Gjendje e panjohur'}</button>)}</div> : <p className="mt-3 text-muted">Nuk u gjet asnjë biznes.</p>}
            </div>}
            {fieldError('business_id') && <p className="font-medium text-danger">{fieldError('business_id')}</p>}
            {selected && selected.status !== 'published' && <p className="rounded-2xl bg-warning-light p-4 text-warning">Ky biznes nuk është i publikuar. Reklama nuk shfaqet publikisht derisa biznesi të publikohet.</p>}
          </section>

          <section aria-labelledby="image-section-title" className="grid gap-1 border-t border-line pt-6 [&>:not(label)]:my-2 [&>h2]:mt-0!">
            <h2 id="image-section-title" className="form-title">Pamja dhe vendosja</h2>
            {id && <label className="flex min-h-11 items-center gap-3"><input type="radio" name="image-mode" checked={imageMode === 'existing'} onChange={() => setImageMode('existing')} /> Mbaj imazhin aktual</label>}
            <label className="flex min-h-11 items-center gap-3"><input type="radio" name="image-mode" checked={imageMode === 'business'} disabled={!photos.length} onChange={() => setImageMode('business')} /> Përdor fotografinë e biznesit</label>
            {imageMode === 'business' && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{photos.map((photo) => <button key={photo.id} type="button" aria-pressed={String(photoId) === String(photo.id)} onClick={() => setPhotoId(String(photo.id))} className={`rounded-2xl border-2 p-1.5 ${String(photoId) === String(photo.id) ? 'border-navy' : 'border-line'}`}><img src={photo.path} alt={photo.alt_text || 'Fotografi e biznesit'} className="h-20 w-full rounded-xl object-cover" /></button>)}</div>}
            {selected && !photos.length && <p className="text-muted">Ky biznes nuk ka fotografi të përdorshme. Ngarkoni një banner të veçantë.</p>}
            <label className="flex min-h-11 items-center gap-3"><input type="radio" name="image-mode" checked={imageMode === 'upload'} onChange={() => setImageMode('upload')} /> Ngarko banner të veçantë</label>
            {imageMode === 'upload' && <label htmlFor="ad-image" className="block rounded-2xl border-[1.5px] border-dashed border-line-strong p-4">JPG, PNG ose WebP deri në 5 MB. {image?.name || 'Zgjidhni skedarin'}<input id="ad-image" className="mt-2 block w-full min-w-0" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { setImage(event.target.files?.[0] || null); setErrors((current) => ({ ...current, image: undefined })) }} /></label>}
            {(fieldError('image') || fieldError('business_image_id')) && <p className="font-medium text-danger">{fieldError('image') || fieldError('business_image_id')}</p>}
          </section>

          <fieldset className="grid gap-3" aria-labelledby="placement-section-title">
            <legend id="placement-section-title" className="font-semibold">Vendosja</legend><p className="mt-1 text-muted">Zgjidhni hapësirën ku do të shfaqet reklama.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(placementLabels).map(([value, label]) => <button key={value} type="button" className={`rounded-2xl border-2 p-4 text-left transition-colors hover:border-navy ${form.placement === value ? 'border-navy bg-sky-soft' : 'border-line bg-white'}`} aria-pressed={form.placement === value} onClick={() => change('placement', value)}>
                <span className="flex size-10 items-center justify-center rounded-xl bg-navy text-xl text-white" aria-hidden="true">{value === 'home_banner' ? '▰' : '▤'}</span>
                <span className="mt-3 block font-semibold">{label}</span><span className="mt-0.5 block text-sm text-muted">{value === 'home_banner' ? 'Ballina kryesore' : 'Pranë listës së rezultateve'}</span>
              </button>)}
            </div>
            {fieldError('placement') && <span className="font-medium text-danger">{fieldError('placement')}</span>}
          </fieldset>

          <section aria-labelledby="schedule-section-title" className="grid gap-4 border-t border-line pt-6">
            <div><h2 id="schedule-section-title" className="form-title">Kohëzgjatja</h2><p className="mt-2 text-muted">Reklama shfaqet vetëm kur është e aktivizuar, biznesi është i publikuar dhe data aktuale është brenda intervalit të caktuar. Orët janë sipas Lipjanit.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="min-w-0 font-semibold">Fillimi *<input className="field mt-1.5" type="datetime-local" value={form.starts_at_local} required onChange={(event) => change('starts_at_local', event.target.value)} aria-invalid={Boolean(fieldError('starts_at_local'))} />{fieldError('starts_at_local') && <span className="mt-1.5 block font-medium text-danger">{fieldError('starts_at_local')}</span>}</label>
              <label className="min-w-0 font-semibold">Mbarimi *<input className="field mt-1.5" type="datetime-local" value={form.ends_at_local} required onChange={(event) => change('ends_at_local', event.target.value)} aria-invalid={Boolean(fieldError('ends_at_local'))} />{fieldError('ends_at_local') && <span className="mt-1.5 block font-medium text-danger">{fieldError('ends_at_local')}</span>}</label>
            </div>
            <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={form.is_active} onChange={(event) => change('is_active', event.target.checked)} /> Aktivizo reklamën</label>
          </section>

          <details className="rounded-2xl bg-sky-light px-4 py-2">
            <summary className="flex min-h-11 items-center font-semibold">Cilësime shtesë</summary>
            <div className="my-3 grid gap-4">
              <label className="min-w-0 font-semibold">Përshkrimi i imazhit <span className="font-normal text-muted">(plotësohet automatikisht)</span><input className="field mt-1.5" value={altTouched || imageMode === 'existing' ? form.alt_text : ''} placeholder={advertisementAltText(selected?.name, imageMode, chosenPhoto?.alt_text)} maxLength="255" onChange={(event) => { setAltTouched(true); change('alt_text', event.target.value) }} aria-invalid={Boolean(fieldError('alt_text'))} />{fieldError('alt_text') && <span className="mt-1.5 block font-medium text-danger">{fieldError('alt_text')}</span>}</label>
              <p className="text-muted">Kur vizitori klikon reklamën, hapet profili i biznesit.</p>
              <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={useExternal} onChange={(event) => { setUseExternal(event.target.checked); if (!event.target.checked) change('destination', '') }} /> Çoje vizitorin në një faqe tjetër</label>
              {useExternal && <label className="min-w-0 font-semibold">Adresa e faqes<input className="field mt-1.5" type="url" value={form.destination} required onChange={(event) => change('destination', event.target.value)} aria-invalid={Boolean(fieldError('destination'))} />{fieldError('destination') && <span className="mt-1.5 block font-medium text-danger">{fieldError('destination')}</span>}</label>}
              <label className="min-w-0 font-semibold">Prioriteti<input className="field mt-1.5" type="number" min="0" max="65535" step="1" value={form.priority} required onChange={(event) => change('priority', event.target.value)} aria-invalid={Boolean(fieldError('priority'))} />{fieldError('priority') && <span className="mt-1.5 block font-medium text-danger">{fieldError('priority')}</span>}</label>
              <p className="text-sm text-muted">Kur disa reklama janë aktive në të njëjtin pozicion, shfaqet ajo me prioritetin më të lartë.</p>
            </div>
          </details>

          <div className="flex flex-wrap gap-3 border-t border-line pt-6">
            <button type="submit" className="button-primary" disabled={saving}>{saving ? 'Duke ruajtur…' : id ? 'Ruaj ndryshimet' : 'Krijo reklamën'}</button>
            <Link href="/admin/advertisements" navigate={navigate} className="button-secondary">Anulo</Link>
          </div>
        </div>

        <aside aria-label="Pamja paraprake" className="min-w-0 xl:sticky xl:top-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Pamje paraprake · {placementText}</p>
            <StatusLabel tone={statusTones[status]}>{statusText}</StatusLabel>
          </div>
          {/* The same card visitors see; inert so its link can't leave the form. */}
          <div className="panel mt-3 p-2.5" inert>
            <AdvertisementCard
              placement={form.placement}
              navigate={() => {}}
              imageFailed={imageFailed}
              onImageError={() => setImageFailed(true)}
              advertisement={{
                image_path: visibleImage,
                alt_text: previewAlt,
                destination: effectiveDestination,
                business: {
                  name: selectedName, slug: selected?.slug || '', is_demo: Boolean(selected?.is_demo),
                  category: businessDetail?.category?.name || null, summary: businessDetail?.description || null,
                },
              }}
            />
          </div>
          {(!visibleImage || imageFailed) && <p className="mt-3 text-muted">Zgjidhni një imazh për ta parë këtu.</p>}
          {!internalDestination && !externalDestination && !selected?.is_demo && <p className="mt-3 text-muted">Butoni shfaqet pasi të zgjidhni biznesin.</p>}
          <p className="mt-3 text-sm text-muted">Pamje paraprake — nuk publikohet pa ruajtur formularin.</p>
        </aside>
      </form>
    </>}
  </AdminLayout>
}
