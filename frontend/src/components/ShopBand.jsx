import CategoryShop from './CategoryShop'

// The sky-blue top of a page, with a shop on the right that stands on the ground.
// With the road it is the whole page.
export default function ShopBand({ children, shop, picture, road = false }) {
  return (
    <div className={`flex flex-col bg-sky ${road ? 'flex-1' : ''}`}>
      <div className="container grid flex-1 items-end pt-3 sm:pt-5 md:grid-cols-[minmax(0,1fr)_300px] md:gap-15">
        <div className="min-w-0 pb-7 md:pb-11">{children}</div>
        {shop && <CategoryShop category={shop} picture={picture} className="ml-auto w-42 md:w-full" />}
      </div>
      <div className={road ? 'road' : 'h-3 bg-ground'} />
    </div>
  )
}
