import { lazy, Suspense, useMemo } from 'react'
import { coordinates, placeLine } from '../lib/business'
import { mapSummary } from '../lib/format'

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
    <section className="mt-9" aria-label={title}>
      <h2 className="card-title">{title}</h2>
      {!profile && (
        <p className="mt-2 text-muted">
          {mapSummary(valid.length, businesses.length)}
        </p>
      )}
      {!valid.length ? (
        profile && (
          <>
            <p className="mt-2.5 text-muted">
              Vendndodhja në hartë nuk është publikuar ende.
            </p>
            {address && <p className="mt-1">{address}</p>}
          </>
        )
      ) : (
        <Suspense
          fallback={
            <p role="status" className="mt-4">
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
