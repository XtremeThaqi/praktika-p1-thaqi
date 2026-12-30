import { useEffect, useState } from 'react'
import { getJson, safeWebsite } from '../lib/api'
import { remainingAdvertisementTime } from '../lib/adExpiry'
import Link from './Link'
import { profilePath } from '../lib/business'
export default function Advertisement({ placement, navigate, className }) {
  const [advertisement, setAdvertisement] = useState(null)
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => {
    let controller
    let expiryTimer
    let expiresAt = 0
    function load() {
      if (expiresAt && performance.now() >= expiresAt) {
        window.clearTimeout(expiryTimer)
        expiresAt = 0
        setAdvertisement(null)
      }
      controller?.abort()
      controller = new AbortController()
      const signal = controller.signal
      const requestStarted = performance.now()
      getJson(`/api/advertisements?placement=${placement}`, signal)
        .then((result) => {
          if (!signal.aborted) {
            window.clearTimeout(expiryTimer)
            const next = result.data[0] || null
            const remaining = next ? remainingAdvertisementTime(next, performance.now() - requestStarted) : 0
            expiresAt = next && remaining > 0 ? performance.now() + remaining : 0
            setAdvertisement(expiresAt ? next : null)
            setImageFailed(false)
            if (expiresAt) {
              expiryTimer = window.setTimeout(() => {
                setAdvertisement(null)
                expiresAt = 0
                load()
              }, Math.floor(remaining))
            } else if (next) {
              expiryTimer = window.setTimeout(load, 250)
            }
          }
        })
        .catch(() => {
          if (!signal.aborted) { window.clearTimeout(expiryTimer); expiresAt = 0; setAdvertisement(null) }
        })
    }
    load()
    const timer = window.setInterval(load, 60000)
    window.addEventListener('focus', load)
    return () => {
      controller?.abort()
      window.clearTimeout(expiryTimer)
      window.clearInterval(timer)
      window.removeEventListener('focus', load)
    }
  }, [placement])
  if (!advertisement) return null
  return (
    <AdvertisementCard
      advertisement={advertisement}
      placement={placement}
      navigate={navigate}
      onImageError={() => setImageFailed(true)}
      imageFailed={imageFailed}
      className={className}
    />
  )
}

// What visitors see; the admin form renders the same card as its preview.
export function AdvertisementCard({ advertisement, placement, navigate, imageFailed = false, onImageError, className = '' }) {
  // Internal destinations and demo businesses open the business profile;
  // only real businesses may link to an external website.
  const opensProfile =
    advertisement.destination?.startsWith('/bizneset/') ||
    advertisement.business.is_demo
  const website = opensProfile ? null : safeWebsite(advertisement.destination)
  // The home banner puts the image next to the text when there is room;
  // the one near the results stays small, with the image on top.
  const banner = placement === 'home_banner'
  const showImage = advertisement.image_path && !imageFailed
  const linkStyle = banner ? 'button-secondary mt-4.5' : 'text-link mt-1'
  return (
    <div className={`@container ${className}`}>
      <aside
        aria-label="Reklamë"
        className={banner
          ? `grid items-center gap-4 rounded-3xl bg-sky-light p-5 ${showImage ? '@2xl:grid-cols-[1fr_1.2fr] @2xl:gap-9' : ''}`
          : 'rounded-[20px] bg-sky-light p-3.5'}
      >
        {!banner && <AdvertisementLabel />}
        {showImage && (
          <img
            src={advertisement.image_path}
            alt={advertisement.alt_text || 'Reklamë e biznesit'}
            className={`w-full object-cover ${banner ? 'h-48 rounded-2xl @2xl:h-62.5' : 'mt-2.5 aspect-video rounded-xl'}`}
            loading="lazy"
            onError={onImageError}
          />
        )}
        <div className="min-w-0">
          {banner && <AdvertisementLabel />}
          <p className={`leading-[1.15] font-semibold wrap-anywhere ${banner ? 'mt-3 text-[2rem]' : 'mt-3 text-[1.3125rem]'}`}>
            {advertisement.business.name}
          </p>
          {advertisement.business.category && (
            <p className="mt-0.5 text-muted">{advertisement.business.category}</p>
          )}
          {banner && advertisement.business.summary && (
            <p className="mt-1.5 line-clamp-2 text-muted sm:text-lg">{advertisement.business.summary}</p>
          )}
          {opensProfile && (
            <Link href={profilePath(advertisement.business.slug)} navigate={navigate} className={linkStyle}>
              Shiko profilin
            </Link>
          )}
          {website && (
            <a className={linkStyle} href={website} target="_blank" rel="noopener noreferrer">
              Hap reklamën
            </a>
          )}
        </div>
      </aside>
    </div>
  )
}

function AdvertisementLabel() {
  return (
    <span className="inline-block rounded-full border-[1.5px] border-line-strong bg-white px-3 py-px text-sm font-semibold">
      Reklamë
    </span>
  )
}
