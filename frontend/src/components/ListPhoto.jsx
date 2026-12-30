import { useState } from 'react'
import Icon from './Icon'

// The small picture in the admin lists; the name is next to it, so no alt text.
export default function ListPhoto({ src, className = '' }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={`flex h-13 items-center justify-center overflow-hidden rounded-xl bg-sky-soft ${className}`}>
      {src && !failed ? (
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <Icon name="shop" className="size-7" />
      )}
    </span>
  )
}
