import { useState } from 'react'
import Link from './Link'
import DemoBadge from './DemoBadge'
import CategoryShop from './CategoryShop'
import { profilePath } from '../lib/business'
export default function BusinessCard({ business, navigate }) {
  const [failedImage, setFailedImage] = useState(false)
  const image = business.image
  return (
    <article className="group @container relative flex h-full min-w-0 flex-col">
      <div className="aspect-3/2 overflow-hidden rounded-[20px] bg-sky-soft">
        {image && !failedImage ? (
          <img
            src={image.path}
            alt={image.alt_text || business.name}
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setFailedImage(true)}
          />
        ) : (
          <CategoryShop category={business.category} className="mx-auto w-[55%]" />
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <h3 className="min-w-0 text-[1.375rem] leading-[1.15] font-semibold wrap-anywhere @min-[20rem]:text-[1.5625rem]">
          {business.name}
        </h3>
        {business.is_demo && <DemoBadge />}
      </div>
      <p className="mt-0.5 text-muted">
        {[business.category?.name || 'Pa kategori', business.settlement?.name].filter(Boolean).join(', ')}
      </p>
      {business.address && <p className="truncate text-muted">{business.address}</p>}
      <p className="mt-1.5 line-clamp-2 text-base text-muted">
        {business.description || 'Përshkrimi nuk është publikuar.'}
      </p>
      <div className="mt-auto pt-1.5">
        {/* The link covers the whole card. */}
        <Link
          href={profilePath(business.slug)}
          navigate={navigate}
          aria-label={`Shiko biznesin: ${business.name}`}
          className="text-link group-hover:decoration-2 after:absolute after:inset-0"
        >
          Shiko biznesin
        </Link>
      </div>
    </article>
  )
}

export function BusinessCardsLoading() {
  return [1, 2, 3].map((item) => (
    <div key={item} aria-hidden="true">
      <div className="aspect-3/2 rounded-[20px] bg-sky-soft" />
      <div className="mt-4 h-6 w-3/4 rounded bg-sky-soft" />
      <div className="mt-3 h-4 w-1/2 rounded bg-sky-soft" />
      <div className="mt-3 h-4 rounded bg-sky-soft" />
    </div>
  ))
}
