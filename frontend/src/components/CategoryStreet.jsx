import Link from './Link'
import CategoryShop from './CategoryShop'
import { shopsPerRow } from '../lib/shopLook'

const loadingShops = [1, 2, 3, 4, 5, 6]

// The shops stand next to each other and every row has its own ground: each shop
// draws a line as wide as the page, so it works for any number of shops.
// Without "navigate" the street is only a picture.
export default function CategoryStreet({ categories, navigate }) {
  const count = (categories || loadingShops).length
  const shop = `relative w-1/2 px-1.5 pb-[9px] sm:w-[calc(100%/var(--tablet))] sm:px-0 lg:w-[calc(100%/var(--desktop))]
    after:absolute after:bottom-0 after:-left-[100vw] after:h-[9px] after:w-[300vw] after:bg-ground`
  return (
    <div className="overflow-x-clip">
      <div
        className="mx-auto max-w-lg sm:max-w-[calc(var(--tablet)*12.35rem)] lg:max-w-[calc(var(--desktop)*12.35rem)]"
        style={{ '--tablet': shopsPerRow(count, 4), '--desktop': shopsPerRow(count, 6) }}
      >
        {categories ? (
          <ul className="flex flex-wrap items-end justify-center" aria-hidden={navigate ? undefined : 'true'}>
            {categories.map((category) => (
              <li key={category.id} className={shop}>
                {navigate ? (
                  <Link
                    href={`/bizneset?category=${encodeURIComponent(category.slug)}`}
                    navigate={navigate}
                    className="relative z-10 block rounded-sm underline-offset-2 hover:underline"
                  >
                    <CategoryShop category={category} />
                  </Link>
                ) : (
                  <CategoryShop category={category} className="z-10" />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-wrap items-end justify-center" aria-hidden="true">
            {loadingShops.map((item) => (
              <div key={item} className={shop}>
                <div className="flex aspect-[212/302] items-end px-[3%]">
                  <div className="h-3/4 w-full bg-white/50" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="road relative -mt-[9px] hidden sm:block" />
    </div>
  )
}
