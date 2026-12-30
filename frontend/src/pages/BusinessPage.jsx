import { useEffect, useMemo, useState } from 'react'
import { getJson, safeWebsite } from '../lib/api'
import {
  phoneUrl,
  emailUrl,
  directionsUrl,
  hasContactDetails,
  placeLine,
  renamedProfilePath,
} from '../lib/business'
import { hoursRange, socialLabel } from '../lib/format'
import { describePage } from '../lib/meta'
import Link from '../components/Link'
import DemoBadge from '../components/DemoBadge'
import ShopBand from '../components/ShopBand'
import BusinessMap from '../components/BusinessMap'

const days = [
  'E diel',
  'E hënë',
  'E martë',
  'E mërkurë',
  'E enjte',
  'E premte',
  'E shtunë',
]

export default function BusinessPage({ slug, navigate }) {
  const [business, setBusiness] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setBusiness(null)
    setError(null)
    getJson(`/api/businesses/${encodeURIComponent(slug)}`, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          const renamed = renamedProfilePath(slug, result.data)
          if (renamed) window.history.replaceState(null, '', renamed)
          setBusiness(result.data)
          document.title = `${result.data.name} · Bizneset e Lipjanit`
          describePage(
            window.location.pathname,
            result.data.description ||
              [result.data.name, result.data.category?.name, result.data.settlement?.name]
                .filter(Boolean)
                .join(' · ')
          )
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(error)
          document.title = `${error.status === 404 ? 'Biznesi nuk u gjet' : 'Profili nuk u ngarkua'} · Bizneset e Lipjanit`
        }
      })
    return () => controller.abort()
  }, [slug, attempt])
  const mapBusinesses = useMemo(() => (business ? [business] : []), [business])

  const backLink = (
    <Link href="/bizneset" navigate={navigate} className="text-link mb-4 no-underline hover:underline">
      ← Kthehu te bizneset
    </Link>
  )

  if (error) {
    const missing = error.status === 404
    return (
      <ShopBand>
        {backLink}
        <div role="alert">
          <h1 className="page-title">
            {missing ? 'Biznesi nuk u gjet' : 'Profili nuk u ngarkua'}
          </h1>
          <p className="mt-3.5 text-lg text-muted sm:text-xl">{error.message}</p>
        </div>
        <div className="mt-6.5 flex flex-wrap gap-3">
          {!missing && (
            <button className="button-dark" onClick={() => setAttempt(attempt + 1)}>
              Provo përsëri
            </button>
          )}
          <Link
            href="/bizneset"
            navigate={navigate}
            className={missing ? 'button-dark' : 'button-secondary'}
          >
            Shiko të gjitha bizneset
          </Link>
        </div>
      </ShopBand>
    )
  }
  if (!business) {
    return (
      <ShopBand>
        {backLink}
        <p role="status" className="text-lg sm:text-xl">Duke ngarkuar profilin…</p>
      </ShopBand>
    )
  }

  // The first photo is the big one; a logo only when there is no other photo.
  const mainImage = business.images.find((image) => image.kind !== 'logo') || business.images[0]
  const otherImages = business.images.filter((image) => image !== mainImage)
  return (
    <>
      <ShopBand shop={business.category || {}}>
        {backLink}
        <h1 className="page-title wrap-anywhere">{business.name}</h1>
        <p className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg text-muted sm:text-xl">
          <span className="min-w-0 wrap-anywhere">
            {placeLine(business) || 'Adresa nuk është publikuar.'}
          </span>
          {business.is_demo && <DemoBadge />}
        </p>
        <ContactButtons business={business} />
      </ShopBand>
      <div className="container grid items-start gap-x-16 gap-y-9 pt-7 pb-18 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {mainImage && (
            <ProfileImage
              key={mainImage.id}
              image={mainImage}
              name={business.name}
              className="mb-8 h-57.5 sm:h-100"
            />
          )}
          <h2 className="card-title">Rreth biznesit</h2>
          <p className="mt-2.5 max-w-[62ch] whitespace-pre-line wrap-anywhere sm:text-[1.1875rem]">
            {business.description || 'Përshkrimi nuk është publikuar.'}
          </p>
          <h2 className="card-title mt-8">Shërbimet</h2>
          {business.services.length ? (
            <ul className="mt-3 flex flex-wrap gap-2.5">
              {business.services.map((service) => (
                <li
                  key={service.id}
                  className="rounded-full bg-sky-soft px-4.5 py-2 font-medium wrap-anywhere"
                >
                  {service.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-muted">Shërbimet nuk janë publikuar.</p>
          )}
          {otherImages.length > 0 && (
            <>
              <h2 className="card-title mt-8">Fotografi</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {otherImages.map((image) => (
                  <ProfileImage
                    key={image.id}
                    image={image}
                    name={business.name}
                    className="aspect-3/2"
                  />
                ))}
              </div>
            </>
          )}
          {!mainImage && (
            <>
              <h2 className="card-title mt-8">Fotografi</h2>
              <p className="mt-2.5 text-muted">Fotografitë nuk janë publikuar ende.</p>
            </>
          )}
          <BusinessMap businesses={mapBusinesses} navigate={navigate} profile />
        </div>
        <div className="min-w-0">
          <h2 className="card-title">Orari i punës</h2>
          {business.hours.length ? (
            <dl className="mt-1.5 divide-y divide-line border-b border-line">
              {[...business.hours]
                .sort(
                  (a, b) =>
                    ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7)
                )
                .map((hour) => (
                  <div
                    key={hour.day_of_week}
                    className="flex flex-wrap justify-between gap-x-3 py-2.25"
                  >
                    <dt>{days[hour.day_of_week]}</dt>
                    <dd>
                      {hour.is_closed
                        ? 'Mbyllur'
                        : hoursRange(hour.opens_at, hour.closes_at)}
                    </dd>
                  </div>
                ))}
            </dl>
          ) : (
            <p className="mt-2.5 text-muted">Orari nuk është publikuar.</p>
          )}
          <ContactDetails business={business} />
          <Link href="/kontakt" navigate={navigate} className="text-link mt-5">
            Diçka nuk është e saktë?
          </Link>
        </div>
      </div>
    </>
  )
}

function ContactButtons({ business }) {
  const phone = phoneUrl(business.phone)
  const email = emailUrl(business.email)
  const website = safeWebsite(business.website)
  const directions = directionsUrl(business)
  if (!phone && !email && !website && !directions) return null
  return (
    <div className="mt-6.5 flex flex-wrap gap-3 max-sm:*:flex-auto">
      {phone && (
        <a className="button-primary" href={phone}>
          Telefono
        </a>
      )}
      {directions && (
        <a
          className="button-secondary"
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
        >
          Shiko udhëzimet
        </a>
      )}
      {/* Without a phone the email is the main button. */}
      {email && (
        <a className={phone ? 'button-secondary' : 'button-primary'} href={email}>
          Dërgo email
        </a>
      )}
      {website && (
        <a
          className="button-secondary"
          href={website}
          target="_blank"
          rel="noopener noreferrer"
        >
          Website
        </a>
      )}
    </div>
  )
}

function ContactDetails({ business }) {
  const socialLinks = Object.entries(business.social_links || {})
    .map(([name, url]) => [name, safeWebsite(url)])
    .filter(([, url]) => url)
  return (
    <>
      <h2 className="card-title mt-8">Kontakti</h2>
      {hasContactDetails(business) ? (
        <div className="mt-2.5 wrap-anywhere">
          {business.phone && <p>{business.phone}</p>}
          {business.email && <p>{business.email}</p>}
          {socialLinks.length > 0 && (
            <ul className="mt-1 flex flex-wrap gap-x-5" aria-label="Rrjetet sociale">
              {socialLinks.map(([name, url]) => (
                <li key={name}>
                  <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">
                    {socialLabel(name)}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="mt-2.5 text-muted">
          Kontakti i këtij biznesi nuk është publikuar ende.
        </p>
      )}
    </>
  )
}

function ProfileImage({ image, name, className }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`flex items-center justify-center overflow-hidden rounded-[20px] bg-sky-soft ${className}`}>
      {failed ? (
        <span className="px-4 text-center text-muted">Fotografia nuk është në dispozicion.</span>
      ) : (
        <img
          src={image.path}
          alt={image.alt_text || name}
          loading="lazy"
          className={`h-full w-full ${image.kind === 'logo' ? 'object-contain p-4' : 'object-cover'}`}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
