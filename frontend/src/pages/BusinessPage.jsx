import { useEffect, useMemo, useState } from 'react'
import { getJson, safeWebsite } from '../lib/api'
import {
  phoneUrl,
  emailUrl,
  directionsUrl,
  hasContactDetails,
  renamedProfilePath,
} from '../lib/business'
import { hoursRange, socialLabel } from '../lib/format'
import { describePage } from '../lib/meta'
import Link from '../components/Link'
import Icon from '../components/Icon'
import DemoBadge from '../components/DemoBadge'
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

  return (
    <section className="container py-10 sm:py-14">
      <Link
        href="/bizneset"
        navigate={navigate}
        className="mb-7 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-forest underline-offset-4 hover:underline"
      >
        ← Kthehu te bizneset
      </Link>
      {!business && !error && <p role="status">Duke ngarkuar profilin…</p>}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-line bg-white p-8"
        >
          <h1 className="section-title">
            {error.status === 404 ? 'Biznesi nuk u gjet' : 'Profili nuk u ngarkua'}
          </h1>
          <p className="mt-4 text-muted">
            {error.status === 404
              ? 'Ky profil nuk ekziston ose nuk është më i publikuar.'
              : error.message}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {error.status !== 404 && (
              <button
                className="button-primary"
                onClick={() => setAttempt(attempt + 1)}
              >
                Provo përsëri
              </button>
            )}
            <Link
              href="/bizneset"
              navigate={navigate}
              className={error.status === 404 ? 'button-primary' : 'button-secondary'}
            >
              Shiko të gjitha bizneset
            </Link>
          </div>
        </div>
      )}
      {business && (
        <>
          <header className="rounded-2xl border border-line bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <p className="eyebrow">{business.category?.name || 'Biznes lokal'}</p>
              {business.is_demo && <DemoBadge />}
            </div>
            <h1 className="page-title mt-4 max-w-4xl break-words">
              {business.name}
            </h1>
            <p className="mt-5 flex items-start gap-2 break-words text-sm leading-6 text-muted sm:text-base">
              <Icon name="pin" className="mt-1 size-5 shrink-0 text-forest" />
              <span>
                {[business.settlement?.name, business.address]
                  .filter(Boolean)
                  .join(' · ') ||
                  'Adresa nuk është publikuar.'}
              </span>
            </p>
          </header>
          {/* Two columns on large screens; on phones the contact card comes first. */}
          <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="contents lg:block lg:min-w-0 lg:space-y-7">
              <section className="order-2 min-w-0 rounded-2xl border border-line bg-white p-6 sm:p-8 lg:order-none">
                <h2 className="card-title">Rreth biznesit</h2>
                <p className="mt-4 max-w-prose whitespace-pre-line break-words leading-8 text-muted">
                  {business.description || 'Përshkrimi nuk është publikuar.'}
                </p>
                <h3 className="mt-8 text-xl font-semibold">Shërbimet</h3>
                {business.services.length ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {business.services.map((service) => (
                      <li
                        key={service.id}
                        className="break-words rounded-lg border border-forest/10 bg-sage-light px-4 py-2 text-sm text-forest"
                      >
                        {service.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-muted">
                    Shërbimet nuk janë publikuar.
                  </p>
                )}
              </section>
              <section className="order-4 min-w-0 rounded-2xl border border-line bg-white p-6 sm:p-8 lg:order-none">
                <h2 className="card-title mb-4">Fotografi</h2>
                <div className={`grid gap-4 ${business.images.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                  {business.images.length ? (
                    business.images.map((image) => (
                      <ProfileImage
                        key={image.id}
                        image={image}
                        name={business.name}
                      />
                    ))
                  ) : (
                    <ProfileImage name={business.name} />
                  )}
                </div>
              </section>
            </div>
            <div className="contents lg:block lg:min-w-0 lg:space-y-7">
              <ContactCard business={business} navigate={navigate} />
              <section className="order-3 min-w-0 rounded-2xl border border-line bg-sage-pale p-6 sm:p-8 lg:order-none">
                <h2 className="card-title">Orari i punës</h2>
                {business.hours.length ? (
                  <dl className="mt-1 divide-y divide-line">
                    {[...business.hours]
                      .sort(
                        (a, b) =>
                          ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7)
                      )
                      .map((hour) => (
                        <div
                          key={hour.day_of_week}
                          className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                        >
                          <dt className="font-medium">{days[hour.day_of_week]}</dt>
                          <dd className="text-muted">
                            {hour.is_closed
                              ? 'Mbyllur'
                              : hoursRange(hour.opens_at, hour.closes_at)}
                          </dd>
                        </div>
                      ))}
                  </dl>
                ) : (
                  <p className="mt-4 text-muted">Orari nuk është publikuar.</p>
                )}
              </section>
            </div>
          </div>
          <BusinessMap businesses={mapBusinesses} navigate={navigate} profile />
        </>
      )}
    </section>
  )
}

function ContactCard({ business, navigate }) {
  const phone = phoneUrl(business.phone)
  const email = emailUrl(business.email)
  const website = safeWebsite(business.website)
  const directions = directionsUrl(business)
  const socialLinks = Object.entries(business.social_links || {})
    .map(([name, url]) => [name, safeWebsite(url)])
    .filter(([, url]) => url)
  return (
    <section className="order-1 min-w-0 rounded-2xl border border-line bg-white p-6 sm:p-8 lg:order-none">
      <h2 className="card-title">Kontakti</h2>
      {hasContactDetails(business) ? (
        <dl className="mt-4 space-y-3 break-words text-sm">
          {business.phone && (
            <div>
              <dt className="font-semibold">Telefoni</dt>
              <dd className="text-muted">{business.phone}</dd>
            </div>
          )}
          {business.email && (
            <div>
              <dt className="font-semibold">Emaili</dt>
              <dd className="text-muted">{business.email}</dd>
            </div>
          )}
          {socialLinks.length > 0 && (
            <div>
              <dt className="font-semibold">Rrjetet sociale</dt>
              <dd className="mt-1 flex flex-wrap gap-x-5">
                {socialLinks.map(([name, url]) => (
                  <a
                    key={name}
                    className="inline-flex min-h-11 items-center font-medium text-forest underline underline-offset-4"
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {socialLabel(name)}
                  </a>
                ))}
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-4 text-muted">
          Kontakti i këtij biznesi nuk është publikuar ende.
        </p>
      )}
      {(phone || email || website || directions) && (
        <div className="mt-6 flex flex-wrap gap-3">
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
          {email && (
            <a className="button-secondary" href={email}>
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
      )}
      <p className="mt-5 border-t border-line pt-3 text-sm">
        <Link
          href="/kontakt"
          navigate={navigate}
          className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4"
        >
          Dërgo një korrigjim
        </Link>
      </p>
    </section>
  )
}

function ProfileImage({ image, name }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-line bg-sage-light">
      {image && !failed ? (
        <img
          src={image.path}
          alt={image.alt_text || name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex flex-col items-center gap-4 text-forest">
          <Icon name="shop" className="size-12" />
          <span className="text-sm">Fotografia nuk është në dispozicion.</span>
        </div>
      )}
    </div>
  )
}
