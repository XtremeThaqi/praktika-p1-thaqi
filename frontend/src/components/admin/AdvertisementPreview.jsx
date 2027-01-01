import { useEffect, useState } from 'react'
import { AdvertisementCard } from '../Advertisement'
import { placementLabels } from '../../lib/advertisementLabels'

export default function AdvertisementPreview({
  placement,
  statusText,
  business,
  businessDetails,
  image,
  altText,
  destination,
}) {
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    setImageFailed(false)
  }, [image])

  const hasButton =
    destination.startsWith('/bizneset/') || /^https?:\/\//i.test(destination) || business?.is_demo

  return (
    <aside aria-label="Pamja paraprake" className="lg:sticky lg:top-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">Pamje paraprake · {placementLabels[placement]}</p>
        <span className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-forest">
          {statusText}
        </span>
      </div>
      {/* The same card that visitors see. "inert" turns off its link, so nobody leaves the form. */}
      <div className="mt-3" inert>
        <AdvertisementCard
          placement={placement}
          navigate={() => {}}
          imageFailed={imageFailed}
          onImageError={() => setImageFailed(true)}
          advertisement={{
            image_path: image,
            alt_text: altText,
            destination,
            business: {
              name: business?.name || 'Emri i biznesit',
              slug: business?.slug || '',
              is_demo: Boolean(business?.is_demo),
              category: businessDetails?.category?.name || null,
              summary: businessDetails?.description || null,
            },
          }}
        />
      </div>
      {(!image || imageFailed) && (
        <p className="mt-3 text-sm text-muted">Zgjidhni një imazh për ta parë këtu.</p>
      )}
      {!hasButton && (
        <p className="mt-3 text-sm text-muted">Butoni shfaqet pasi të zgjidhni biznesin.</p>
      )}
      <p className="mt-3 text-xs text-muted">
        Pamje paraprake — nuk publikohet pa ruajtur formularin.
      </p>
    </aside>
  )
}
