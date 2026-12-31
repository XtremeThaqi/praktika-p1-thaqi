import { shopLook } from '../lib/shopLook'

export default function CategoryDot({ category }) {
  return (
    <span
      aria-hidden="true"
      className="mr-2 inline-block size-3 rounded"
      style={{ backgroundColor: shopLook(category).color }}
    />
  )
}
