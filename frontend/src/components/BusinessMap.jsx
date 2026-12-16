import { lazy, Suspense, useMemo } from 'react'
import { coordinates, placeLine } from '../lib/business'
import { mapSummary } from '../lib/format'
import Icon from './Icon'

const LeafletMap = lazy(() => import('./LeafletMap'))

export default function BusinessMap({
  businesses,
  navigate,
  title = 'Vendndodhja',
  profile = false,
}) {
  // Stable while the businesses don't change, so the map isn't rebuilt on every render.
  const valid = useMemo(
    () => businesses.filter((business) => coordinates(business)),
    [businesses]
  )
  const address = profile && businesses[0] ? placeLine(businesses[0]) : ''
  // A results page with no pin has nothing to show on a map: no card at all.
  if (!profile && !valid.length) return null
  return (
    <section
      className="mt-7 rounded-2xl border border-line bg-white p-6 sm:p-8"
      aria-label={title}
    >
      <h2 className="card-title">{title}</h2>
      {!profile && (
        <p className="mt-4 text-sm leading-6 text-muted">
          {mapSummary(valid.length, businesses.length)}
        </p>
      )}
      {!valid.length ? (
        profile && (
          <>
            <p className="mt-4 text-muted">
              Vendndodhja në hartë nuk është publikuar ende.
            </p>
            {address && (
              <p className="mt-3 flex items-start gap-2 text-sm leading-6">
                <Icon name="pin" className="mt-1 size-4 shrink-0 text-forest" />
                <span>{address}</span>
              </p>
            )}
          </>
        )
      ) : (
        <Suspense
          fallback={
            <p role="status" className="mt-4 text-sm">
              Duke ngarkuar hartën…
            </p>
          }
        >
          <LeafletMap businesses={valid} navigate={navigate} />
        </Suspense>
      )}
    </section>
  )
}
