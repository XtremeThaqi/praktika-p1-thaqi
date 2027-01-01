import { useEffect, useState } from 'react'
import { getJson, safeWebsite } from '../lib/api'
import { remainingAdvertisementTime } from '../lib/adExpiry'
import Icon from './Icon'
import Link from './Link'
import { profilePath } from '../lib/business'
export default function Advertisement({ placement, navigate }) {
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
            const newAdvertisement = result.data[0] || null
            const remaining = newAdvertisement
              ? remainingAdvertisementTime(newAdvertisement, performance.now() - requestStarted)
              : 0
            expiresAt = remaining > 0 ? performance.now() + remaining : 0
            setAdvertisement(expiresAt ? newAdvertisement : null)
            setImageFailed(false)
            if (expiresAt) {
              expiryTimer = window.setTimeout(() => {
                setAdvertisement(null)
                expiresAt = 0
                load()
              }, Math.floor(remaining))
            } else if (newAdvertisement) {
              // It ended while the answer was on its way: ask again for the next one.
              expiryTimer = window.setTimeout(load, 250)
            }
          }
        })
        .catch(() => {
          if (!signal.aborted) {
            window.clearTimeout(expiryTimer)
            expiresAt = 0
            setAdvertisement(null)
          }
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
    />
  )
}

// What visitors see; the admin form renders the same card as its preview.
export function AdvertisementCard({
  advertisement,
  placement,
  navigate,
  imageFailed = false,
  onImageError,
}) {
  // Internal destinations and demo businesses open the business profile;
  // only real businesses may link to an external website.
  const opensProfile =
    advertisement.destination?.startsWith('/bizneset/') || advertisement.business.is_demo
  const website = opensProfile ? null : safeWebsite(advertisement.destination)
  // The home banner is a compact row when there is room (image 40% wide,
  // 256 px tall) so it doesn't outweigh the page; the sidebar slot stays stacked.
  const banner = placement === 'home_banner'
  const showImage = advertisement.image_path && !imageFailed
  const spaceAboveText = showImage ? 'mt-4 @xl:mt-0' : ''
  const spaceAboveName = advertisement.business.category ? 'mt-1' : 'mt-3'
  return (
    <div className="@container">
      <aside
        aria-label="Reklamë"
        className={`rounded-2xl border border-sponsor-line bg-sponsor p-5 sm:p-6 ${banner ? '@xl:flex @xl:items-center @xl:gap-8' : ''}`}
      >
        {!banner && <p className="eyebrow text-sponsor-ink">Reklamë</p>}
        {showImage && (
          <img
            src={advertisement.image_path}
            alt={advertisement.alt_text || 'Reklamë e biznesit'}
            className={`w-full rounded-lg object-cover ${banner ? 'aspect-video @xl:aspect-auto @xl:h-64 @xl:w-2/5 @xl:shrink-0' : 'mt-4 aspect-[16/7]'}`}
            loading="lazy"
            onError={onImageError}
          />
        )}
        <div className={banner ? `min-w-0 ${spaceAboveText}` : ''}>
          {banner && <p className="eyebrow text-sponsor-ink">Reklamë</p>}
          {banner && advertisement.business.category && (
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.13em] text-forest">
              {advertisement.business.category}
            </p>
          )}
          <p
            className={
              banner
                ? `${spaceAboveName} font-display text-2xl leading-tight`
                : 'mt-4 font-semibold'
            }
          >
            {advertisement.business.name}
          </p>
          {banner && advertisement.business.summary && (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
              {advertisement.business.summary}
            </p>
          )}
          {(opensProfile || website) && (
            <div className="mt-4">
              {opensProfile ? (
                <Link
                  href={profilePath(advertisement.business.slug)}
                  navigate={navigate}
                  className="button-secondary"
                >
                  Shiko profilin e biznesit <Icon />
                </Link>
              ) : (
                <a
                  className="button-secondary"
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Hap reklamën <Icon />
                </a>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
