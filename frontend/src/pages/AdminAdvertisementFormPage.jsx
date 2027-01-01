import { useEffect, useState } from 'react'
import Link from '../components/Link'
import AdvertisementBusinessSection from '../components/admin/AdvertisementBusinessSection'
import AdvertisementImageSection from '../components/admin/AdvertisementImageSection'
import AdvertisementMoreSettings from '../components/admin/AdvertisementMoreSettings'
import AdvertisementPlacementSection from '../components/admin/AdvertisementPlacementSection'
import AdvertisementPreview from '../components/admin/AdvertisementPreview'
import AdvertisementTimeSection from '../components/admin/AdvertisementTimeSection'
import ErrorBox from '../components/admin/ErrorBox'
import { adminRequest, isSessionProblem } from '../lib/admin'
import { previewAdvertisementDestination } from '../lib/advertisementDestination'
import { advertisementAltText } from '../lib/advertisementImage'
import { advertisementStatusLabels } from '../lib/advertisementLabels'
import { createAdvertisement, saveAdvertisementEditWithImage } from '../lib/advertisementSave'
import { useFileUrl } from '../lib/useFileUrl'
import AdminLayout from './AdminLayout'

const emptyForm = {
  business_id: '',
  placement: 'home_banner',
  alt_text: '',
  destination: '',
  starts_at_local: '',
  ends_at_local: '',
  priority: 0,
  is_active: false,
}

export default function AdminAdvertisementFormPage({ id, navigate, onLogout, onSessionExpired }) {
  // The data of the form
  const [form, setForm] = useState(emptyForm)
  const [business, setBusiness] = useState(null)
  const [useExternal, setUseExternal] = useState(false)
  const [altTouched, setAltTouched] = useState(false)
  const [savedStatus, setSavedStatus] = useState('')
  // The image: the saved one, a photo of the business or a new file
  const [imageMode, setImageMode] = useState(id ? 'existing' : 'business')
  const [savedImage, setSavedImage] = useState('')
  const [businessDetails, setBusinessDetails] = useState(null)
  const [photos, setPhotos] = useState([])
  const [photoId, setPhotoId] = useState('')
  const [file, setFile] = useState(null)
  const fileUrl = useFileUrl(file)
  // Loading, saving and errors
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return undefined
    let active = true
    adminRequest(`/api/admin/advertisements/${id}`)
      .then(({ data: advertisement }) => {
        if (!active) return
        setForm({
          business_id: advertisement.business.id,
          placement: advertisement.placement,
          alt_text: advertisement.alt_text,
          destination: advertisement.destination,
          starts_at_local: advertisement.starts_at_local,
          ends_at_local: advertisement.ends_at_local,
          priority: advertisement.priority,
          is_active: advertisement.is_active,
        })
        setBusiness(advertisement.business)
        setUseExternal(Boolean(advertisement.destination))
        setSavedImage(advertisement.image_path)
        setSavedStatus(advertisement.status)
        setLoading(false)
      })
      .catch((problem) => {
        if (!active) return
        if (isSessionProblem(problem)) {
          onSessionExpired()
          return
        }
        setError(problem.message)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, onSessionExpired])

  // The chosen business brings its photos for the image, and its details for the preview.
  useEffect(() => {
    if (!form.business_id) return undefined
    let active = true
    adminRequest(`/api/admin/businesses/${form.business_id}`)
      .then(({ data }) => {
        if (!active) return
        const galleryPhotos = (data.images || []).filter((photo) => photo.kind === 'gallery')
        setBusinessDetails(data)
        setPhotos(galleryPhotos)
        setPhotoId(String(galleryPhotos[0]?.id || ''))
        if (!id && galleryPhotos.length === 0) setImageMode('upload')
      })
      .catch((problem) => {
        if (active) showProblem(problem)
      })
    return () => {
      active = false
    }
  }, [form.business_id, id])

  function showProblem(problem) {
    if (isSessionProblem(problem)) {
      onSessionExpired()
      return
    }
    const fieldErrors = problem.errors || {}
    setErrors(fieldErrors)
    setError(Object.keys(fieldErrors).length ? '' : problem.message)
  }

  function changeField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function chooseBusiness(chosenBusiness) {
    setBusiness(chosenBusiness)
    changeField('business_id', chosenBusiness.id)
    if (String(form.business_id) === String(chosenBusiness.id)) return
    // The old image and its text belong to the other business.
    setImageMode('business')
    setPhotoId('')
    setPhotos([])
    setFile(null)
    changeField('alt_text', '')
    setAltTouched(false)
  }

  function changeFile(chosenFile) {
    setFile(chosenFile)
    setErrors((current) => ({ ...current, image: undefined }))
  }

  function changeUseExternal(checked) {
    setUseExternal(checked)
    if (!checked) changeField('destination', '')
  }

  function changeAltText(text) {
    setAltTouched(true)
    changeField('alt_text', text)
  }

  const photo = photos.find((onePhoto) => String(onePhoto.id) === String(photoId))
  const automaticAltText = advertisementAltText(business?.name, imageMode, photo?.alt_text)
  const keepsOwnAltText = altTouched || imageMode === 'existing'
  const altText = (keepsOwnAltText && form.alt_text.trim()) || automaticAltText

  function visibleImage() {
    if (imageMode === 'business') return photo?.path
    if (imageMode === 'upload') return fileUrl
    return savedImage
  }

  function missingFieldErrors() {
    if (!form.business_id) return { business_id: ['Zgjidhni biznesin.'] }
    const imageMissing = (imageMode === 'business' && !photoId) || (imageMode === 'upload' && !file)
    if (imageMissing) {
      return { image: ['Zgjidhni një fotografi të biznesit ose ngarkoni një banner.'] }
    }
    return null
  }

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const missing = missingFieldErrors()
    setErrors(missing || {})
    setError('')
    if (missing) return

    setSaving(true)
    try {
      await sendAdvertisement({ ...form, alt_text: altText })
      navigate('/admin/advertisements')
    } catch (problem) {
      showSaveProblem(problem)
    } finally {
      setSaving(false)
    }
  }

  function sendAdvertisement(details) {
    if (!id) return createAdvertisement(adminRequest, details, imageMode, file, photoId)
    if (imageMode !== 'existing') {
      return saveAdvertisementEditWithImage(adminRequest, id, details, imageMode, file, photoId)
    }
    return adminRequest(`/api/admin/advertisements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(details),
    })
  }

  function showSaveProblem(problem) {
    showProblem(problem)
    const replacingImage = id && imageMode !== 'existing'
    if (!replacingImage || isSessionProblem(problem)) return
    setError(
      problem.status === 422
        ? 'Ndryshimet nuk u ruajtën. Reklama dhe imazhi ekzistues mbetën të pandryshuar.'
        : 'Ruajtja nuk u konfirmua. Kontrolloni reklamën para se të provoni përsëri.',
    )
  }

  function statusText() {
    if (!savedStatus) return 'Reklamë e re'
    return advertisementStatusLabels[savedStatus] || 'Në pritje të publikimit'
  }

  function saveButtonText() {
    if (saving) return 'Duke ruajtur…'
    return id ? 'Ruaj ndryshimet' : 'Krijo reklamën'
  }

  return (
    <AdminLayout
      title={id ? 'Ndrysho reklamën' : 'Shto reklamë'}
      current="advertisements"
      navigate={navigate}
      onLogout={onLogout}
    >
      <Link href="/admin/advertisements" navigate={navigate} className="text-link text-sm">
        ← Kthehu te reklamat
      </Link>
      {error && <ErrorBox>{error}</ErrorBox>}
      {loading && (
        <p role="status" className="mt-6">
          Duke ngarkuar reklamën…
        </p>
      )}
      {!loading && (
        <form
          onSubmit={save}
          className="mt-6 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(320px,390px)] lg:items-start"
        >
          <div className="card grid gap-5 p-5 sm:p-7">
            <AdvertisementBusinessSection
              business={business}
              onChoose={chooseBusiness}
              error={errors.business_id?.[0]}
              onSearchError={setError}
              onSessionExpired={onSessionExpired}
            />
            <AdvertisementImageSection
              editing={Boolean(id)}
              business={business}
              imageMode={imageMode}
              onModeChange={setImageMode}
              photos={photos}
              photoId={photoId}
              onPhotoChange={setPhotoId}
              file={file}
              onFileChange={changeFile}
              error={errors.image?.[0] || errors.business_image_id?.[0]}
            />
            <AdvertisementPlacementSection
              placement={form.placement}
              onChange={(placement) => changeField('placement', placement)}
              error={errors.placement?.[0]}
            />
            <AdvertisementTimeSection
              form={form}
              onChange={changeField}
              startError={errors.starts_at_local?.[0]}
              endError={errors.ends_at_local?.[0]}
            />
            <AdvertisementMoreSettings
              form={form}
              onChange={changeField}
              errors={errors}
              altText={keepsOwnAltText ? form.alt_text : ''}
              automaticAltText={automaticAltText}
              onAltTextChange={changeAltText}
              useExternal={useExternal}
              onUseExternalChange={changeUseExternal}
            />
            <div className="flex flex-wrap gap-3 border-t border-line pt-6">
              <button type="submit" className="button-primary" disabled={saving}>
                {saveButtonText()}
              </button>
              <Link href="/admin/advertisements" navigate={navigate} className="button-secondary">
                Anulo
              </Link>
            </div>
          </div>
          <AdvertisementPreview
            placement={form.placement}
            statusText={statusText()}
            business={business}
            businessDetails={businessDetails}
            image={visibleImage()}
            altText={altText}
            destination={previewAdvertisementDestination(form.destination, business)}
          />
        </form>
      )}
    </AdminLayout>
  )
}
