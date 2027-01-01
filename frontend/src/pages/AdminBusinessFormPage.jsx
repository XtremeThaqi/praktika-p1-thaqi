import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from '../components/Link'
import BusinessBasicSection from '../components/admin/BusinessBasicSection'
import BusinessErrorList from '../components/admin/BusinessErrorList'
import BusinessLocationSection from '../components/admin/BusinessLocationSection'
import BusinessMediaSection from '../components/admin/BusinessMediaSection'
import BusinessScheduleSection from '../components/admin/BusinessScheduleSection'
import ErrorBox from '../components/admin/ErrorBox'
import { adminRequest, isSessionProblem, unreadableAnswer } from '../lib/admin'
import {
  blankHours,
  businessDetails,
  confirmArchiveAction,
  confirmLogoutAction,
  emptyBusinessForm,
  firstInvalidField,
  focusInvalidField,
  formFromBusiness,
  guardUnsavedHistory,
  hasNewImage,
  hoursFromBusiness,
  sectionForField,
} from '../lib/businessForm'
import AdminLayout from './AdminLayout'

// A new "inputKey" makes React create the file input again: the only way to empty it.
const noImage = { file: null, kind: 'gallery', altText: '', inputKey: 0 }

export default function AdminBusinessFormPage({ id, navigate, onLogout, onSessionExpired }) {
  // The data of the form
  const [form, setForm] = useState(emptyBusinessForm)
  const [hours, setHours] = useState(blankHours)
  // The two times that the button "Apliko orarin" copies to Monday-Friday
  const [weekdayHours, setWeekdayHours] = useState({ opens_at: '08:00', closes_at: '17:00' })
  const [images, setImages] = useState([])
  const [newImage, setNewImage] = useState(noImage)
  // What the save button does with a draft: "draft" or "publish"
  const [intent, setIntent] = useState('draft')
  const [savedId, setSavedId] = useState(id)
  const [dirty, setDirty] = useState(false)
  // Loading, saving and errors
  const [lookups, setLookups] = useState(null) // the categories, settlements and services
  const [loaded, setLoaded] = useState(!id)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  // What is open on the page, and which field gets the focus next
  const [openSections, setOpenSections] = useState({
    basic: true,
    location: true,
    schedule: false,
    media: false,
  })
  const [coordinatesOpen, setCoordinatesOpen] = useState(false)
  const [socialOpen, setSocialOpen] = useState(false)
  const [fieldToFocus, setFieldToFocus] = useState(null)
  const restoringHistory = useRef(false)

  function showBusiness(business) {
    setForm(formFromBusiness(business))
    setHours(hoursFromBusiness(business))
    setImages(business.images)
  }

  useEffect(() => {
    let active = true
    setLoadError('')
    setLoaded(!id)
    Promise.all([
      adminRequest('/api/categories'),
      adminRequest('/api/settlements'),
      adminRequest('/api/services'),
      id ? adminRequest(`/api/admin/businesses/${id}`) : null,
    ])
      .then(([categories, settlements, services, business]) => {
        if (!active) return
        setLookups({
          categories: categories.data,
          settlements: settlements.data,
          services: services.data,
        })
        if (business) showBusiness(business.data)
        setDirty(false)
        setLoaded(true)
      })
      .catch((problem) => {
        if (!active) return
        if (isSessionProblem(problem)) onSessionExpired()
        else setLoadError(problem.message)
      })
    return () => {
      active = false
    }
  }, [id, loadAttempt, onSessionExpired])

  // Warn before the tab is closed or reloaded with unsaved changes.
  useEffect(() => {
    const warn = (event) => {
      if (dirty) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => {
    const warnBack = (event) =>
      guardUnsavedHistory(event, dirty, restoringHistory, window.history, confirmLeave)
    // "true" (capture) is meant to run this before the listener in App.jsx that changes the page.
    window.addEventListener('popstate', warnBack, true)
    return () => window.removeEventListener('popstate', warnBack, true)
  }, [dirty])

  // The field can be in a closed section: focus it only after React has opened the section.
  useLayoutEffect(() => {
    if (!fieldToFocus) return
    focusInvalidField(fieldToFocus)
    setFieldToFocus(null)
  }, [fieldToFocus])

  function goTo(field) {
    setOpenSections((current) => ({ ...current, [sectionForField(field)]: true }))
    if (field === 'latitude' || field === 'longitude') setCoordinatesOpen(true)
    if (field.startsWith('social_links-')) setSocialOpen(true)
    setFieldToFocus(field)
  }

  function toggleSection(name) {
    setOpenSections((current) => ({ ...current, [name]: !current[name] }))
  }

  // "savedPart" tells what was already saved before the problem.
  function showProblem(problem, savedPart = '') {
    if (isSessionProblem(problem)) {
      onSessionExpired()
      return
    }
    const fieldErrors = problem.status === 422 ? problem.errors || {} : {}
    setErrors(fieldErrors)
    setMessage(savedPart ? `${savedPart} ${problem.message}` : problem.message)
    if (Object.keys(fieldErrors).length) goTo(firstInvalidField(fieldErrors, hours))
  }

  function changeField(field, value) {
    setDirty(true)
    setForm((current) => {
      const changed = { ...current, [field]: value }
      const isPlace = ['address', 'latitude', 'longitude'].includes(field)
      // A new place must be checked again.
      if (isPlace && String(current[field] ?? '') !== String(value ?? '')) {
        changed.location_verified = false
      }
      return changed
    })
  }

  function changePoint(latitude, longitude) {
    setDirty(true)
    setForm((current) => ({ ...current, latitude, longitude, location_verified: false }))
  }

  function changeHours(newHours) {
    setDirty(true)
    setHours(newHours)
  }

  function changeNewImage(changes) {
    setDirty(true)
    setNewImage((current) => ({ ...current, ...changes }))
  }

  function clearFile() {
    setNewImage((current) => ({ ...current, file: null, inputKey: current.inputKey + 1 }))
  }

  function clearFileAndText() {
    clearFile()
    setNewImage((current) => ({ ...current, altText: '' }))
  }

  async function save(event) {
    event.preventDefault()
    if (saving) return
    if (newImage.file && !newImage.altText.trim()) {
      setErrors({ alt_text: ['Përshkrimi alternativ kërkohet kur zgjidhni një imazh.'] })
      setMessage('Plotësoni përshkrimin e imazhit para ruajtjes.')
      goTo('alt_text')
      return
    }

    setSaving(true)
    setErrors({})
    setMessage('')
    try {
      await saveAllSteps()
    } finally {
      setSaving(false)
    }
  }

  // Details first, then publication, then the image. Every step that worked stays saved.
  async function saveAllSteps() {
    let businessId
    try {
      businessId = await saveDetails()
    } catch (problem) {
      showProblem(problem)
      return
    }

    let published = form.status === 'published'
    if (intent === 'publish' && !published) {
      try {
        await publish(businessId)
        published = true
      } catch (problem) {
        showProblem(problem, 'Ndryshimet u ruajtën si draft; publikimi nuk u krye.')
        return
      }
    }

    if (newImage.file) {
      try {
        setImages(await uploadImage(businessId))
        clearFileAndText()
      } catch (problem) {
        showImageProblem(problem, published)
        return
      }
    }

    setDirty(false)
    navigate('/admin/businesses')
  }

  async function saveDetails() {
    const details = businessDetails(form, hours)
    // Only the publish and archive buttons may change the status of a saved business.
    if (savedId) delete details.status
    const path = savedId ? `/api/admin/businesses/${savedId}` : '/api/admin/businesses'
    const response = await adminRequest(path, {
      method: savedId ? 'PUT' : 'POST',
      body: JSON.stringify(details),
    })
    setSavedId(response.data.id)
    return response.data.id
  }

  async function publish(businessId) {
    await adminRequest(`/api/admin/businesses/${businessId}/publish`, { method: 'PATCH' })
    setForm((current) => ({ ...current, status: 'published' }))
  }

  // Returns the images that the business has after the upload.
  async function uploadImage(businessId) {
    const body = new FormData()
    body.append('image', newImage.file)
    body.append('kind', newImage.kind)
    body.append('alt_text', newImage.altText.trim())
    try {
      const response = await adminRequest(`/api/admin/businesses/${businessId}/images`, {
        method: 'POST',
        body,
      })
      return response.data.images
    } catch (problem) {
      if (problem.message !== unreadableAnswer) throw problem
      return findUploadedImage(businessId, problem)
    }
  }

  // After an unreadable answer the image can still be saved. Look for it in the saved list,
  // so that the user doesn't upload the same image twice.
  async function findUploadedImage(businessId, problem) {
    const knownIds = new Set(images.map((image) => image.id))
    let savedImages
    try {
      const response = await adminRequest(`/api/admin/businesses/${businessId}`)
      savedImages = response.data.images
    } catch {
      throw problem
    }
    if (!hasNewImage(savedImages, knownIds, newImage.altText.trim(), newImage.kind)) throw problem
    return savedImages
  }

  function showImageProblem(problem, published) {
    const savedPart = published ? 'Biznesi u publikua' : 'Biznesi u ruajt si draft'
    if (problem.status === 422) {
      showProblem(problem, `${savedPart}, por imazhi nuk u ngarkua.`)
      return
    }
    setErrors({ image: [problem.message] })
    setMessage(`${savedPart}, por ngarkimi i imazhit nuk u konfirmua.`)
    goTo('image')
  }

  async function removeImage(image) {
    if (!window.confirm(`A dëshironi ta hiqni imazhin “${image.alt_text}”?`)) return
    try {
      const response = await adminRequest(`/api/admin/businesses/${savedId}/images/${image.id}`, {
        method: 'DELETE',
      })
      setImages(response.data.images)
      setMessage('Imazhi u hoq.')
    } catch (problem) {
      showProblem(problem)
    }
  }

  async function archive() {
    if (!confirmArchiveAction(form.name, dirty, (question) => window.confirm(question))) return
    setSaving(true)
    try {
      const response = await adminRequest(`/api/admin/businesses/${savedId}/archive`, {
        method: 'PATCH',
      })
      showBusiness(response.data)
      clearFileAndText()
      setIntent('draft')
      setMessage('Biznesi u arkivua.')
      setDirty(false)
    } catch (problem) {
      showProblem(problem)
    } finally {
      setSaving(false)
    }
  }

  function leave(href) {
    if (!dirty || confirmLeave()) navigate(href)
  }

  function saveButtonText() {
    if (saving) return 'Duke ruajtur…'
    if (form.status === 'draft' && intent === 'publish') return 'Publiko biznesin'
    return savedId ? 'Ruaj ndryshimet' : 'Ruaj si draft'
  }

  // What every text field and select in the sections needs.
  const fieldProps = { form, errors, intent, onChange: changeField }

  return (
    <AdminLayout
      title={id ? 'Ndrysho biznesin' : 'Shto biznes'}
      current="businesses"
      navigate={leave}
      onLogout={onLogout}
      confirmLogout={() => confirmLogoutAction(dirty, (question) => window.confirm(question))}
    >
      <Link
        href="/admin/businesses"
        navigate={leave}
        className="inline-flex min-h-11 items-center text-sm font-semibold underline"
      >
        ← Kthehu te lista
      </Link>
      {loadError && (
        <ErrorBox
          className="mt-6"
          buttonClass="underline"
          onRetry={() => setLoadAttempt(loadAttempt + 1)}
        >
          {loadError}
        </ErrorBox>
      )}
      {!loaded && !loadError && (
        <p role="status" className="mt-6">
          Duke ngarkuar formularin…
        </p>
      )}
      {loaded && lookups && (
        <>
          {message && (
            <p role="alert" className="mt-5 rounded-xl border border-line bg-white p-4">
              {message}
            </p>
          )}
          <BusinessErrorList errors={errors} hours={hours} onSelect={goTo} />
          {savedId && !id && (
            <Link
              href={`/admin/businesses/${savedId}`}
              navigate={leave}
              className="mt-3 inline-block underline"
            >
              Hap biznesin e ruajtur
            </Link>
          )}
          <form onSubmit={save} noValidate className="mt-5 space-y-4 pb-20">
            {form.status === 'draft' && (
              <fieldset className="card p-4 sm:p-5">
                <legend className="px-1 text-sm font-semibold text-forest">
                  Statusi pas ruajtjes
                </legend>
                <div className="flex flex-wrap gap-5 text-sm">
                  <label className="check-row gap-2">
                    <input
                      type="radio"
                      name="save-intent"
                      checked={intent === 'draft'}
                      onChange={() => setIntent('draft')}
                    />
                    {savedId ? 'Ruaj ndryshimet' : 'Ruaj si draft'}
                  </label>
                  <label className="check-row gap-2">
                    <input
                      type="radio"
                      name="save-intent"
                      checked={intent === 'publish'}
                      onChange={() => setIntent('publish')}
                    />
                    Publiko biznesin
                  </label>
                </div>
                <p className="text-xs text-muted">
                  Për draft mjafton emri. Publikimi kërkon edhe përshkrimin, kategorinë,
                  vendbanimin, telefonin, adresën dhe vendndodhjen e konfirmuar.
                </p>
              </fieldset>
            )}
            {form.is_demo && (
              <p className="rounded-2xl border border-line bg-mist px-4 py-3 text-sm">
                Profil demo: telefoni, adresa dhe pini nuk kërkohen.
              </p>
            )}
            <BusinessBasicSection
              open={openSections.basic}
              onToggle={() => toggleSection('basic')}
              lookups={lookups}
              {...fieldProps}
            />
            <BusinessLocationSection
              open={openSections.location}
              onToggle={() => toggleSection('location')}
              coordinatesOpen={coordinatesOpen}
              onToggleCoordinates={() => setCoordinatesOpen(!coordinatesOpen)}
              onPointChange={changePoint}
              {...fieldProps}
            />
            <BusinessScheduleSection
              open={openSections.schedule}
              onToggle={() => toggleSection('schedule')}
              services={lookups.services}
              chosenServices={form.services}
              onServicesChange={(services) => changeField('services', services)}
              hours={hours}
              onHoursChange={changeHours}
              weekdayHours={weekdayHours}
              onWeekdayHoursChange={setWeekdayHours}
              errors={errors}
              onMessage={setMessage}
            />
            <BusinessMediaSection
              open={openSections.media}
              onToggle={() => toggleSection('media')}
              images={images}
              onRemoveImage={removeImage}
              newImage={newImage}
              onNewImageChange={changeNewImage}
              onClearFile={clearFile}
              socialOpen={socialOpen}
              onToggleSocial={() => setSocialOpen(!socialOpen)}
              {...fieldProps}
            />
            <div className="sticky bottom-0 z-20 -mx-2 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white/95 p-3 shadow-lg backdrop-blur sm:mx-0">
              <button type="submit" disabled={saving} className="button-primary">
                {saveButtonText()}
              </button>
              <Link href="/admin/businesses" navigate={leave} className="button-secondary">
                Anulo
              </Link>
              {savedId && form.status !== 'archived' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={archive}
                  className="button-secondary"
                >
                  Arkivo
                </button>
              )}
              {saving && (
                <span role="status" className="text-sm">
                  Duke ruajtur biznesin…
                </span>
              )}
            </div>
          </form>
        </>
      )}
    </AdminLayout>
  )
}

function confirmLeave() {
  return window.confirm('Keni ndryshime të paruajtura. Të largoheni?')
}
