import { shopLook, signSize } from '../lib/shopLook'

const pictures = {
  car: (
    <>
      <path d="m62 176 9-20h38l9 20h8v20H54v-20z" />
      <circle cx="70" cy="197" r="8" />
      <circle cx="110" cy="197" r="8" />
    </>
  ),
  cup: (
    <>
      <path d="M66 156h40v22a16 16 0 0 1-16 16h-8a16 16 0 0 1-16-16z" />
      <path d="M106 162h7a8 8 0 0 1 0 16h-7" fill="none" strokeWidth="6" />
      <path d="M60 201h54" strokeWidth="6" />
    </>
  ),
  cross: <path d="M80 152h20v16h16v20h-16v16H80v-16H64v-20h16z" />,
  briefcase: (
    <>
      <path d="M58 164h64v38H58z" />
      <path d="M78 164v-10h24v10" fill="none" strokeWidth="6" />
    </>
  ),
  laptop: (
    <>
      <path d="M62 156h56v36H62z" />
      <path d="M52 201h76" strokeWidth="7" />
    </>
  ),
  bag: (
    <>
      <path d="M66 168h48l5 36H61z" />
      <path d="M78 168v-5a12 12 0 0 1 24 0v5" fill="none" strokeWidth="6" />
    </>
  ),
  mail: (
    <>
      <path d="M58 158h64v44H58z" />
      <path d="m60 162 30 22 30-22" fill="none" stroke="white" strokeWidth="6" />
    </>
  ),
  shop: (
    <>
      <path d="M64 156h52l8 18H56z" />
      <path d="M62 180h56v24H62z" />
      <path d="M82 204v-14h16v14z" fill="white" stroke="none" />
    </>
  ),
}
const roofs = {
  flat: (top) => `M0 ${top}h200v-12H0z`,
  gable: (top) => `M-4 ${top}l104-46 104 46z`,
  block: (top) => `M10 ${top}v-18h180v18z`,
}

// The shop of a category; the name on the sign is real text.
export default function CategoryShop({ category, picture, className = '' }) {
  const look = shopLook(category)
  const name = category?.name || 'Biznes lokal'
  const upstairs = 34 - look.top
  return (
    <span className={`@container relative block ${className}`}>
      <svg viewBox="-6 -40 212 302" className="block w-full" aria-hidden="true">
        <g fill={look.color}>
          <path d={roofs[look.roof](look.top)} />
          <path d={`M0 ${look.top}h200v${262 - look.top}H0z`} fill={look.wall} />
          {upstairs > 0 && [38, 83, 128].map((x) => (
            <rect key={x} x={x} y={look.top + 13} width="34" height={upstairs} rx="2" fill="white" opacity=".75" />
          ))}
          <path d="M0 60h200v46H0z" />
          <path d="M20 112h124v104H20z" fill="#eef4f8" />
          <g transform="translate(-8 0)" stroke={look.color} strokeLinecap="round">
            {pictures[picture || look.picture]}
          </g>
          <path d="M154 112h32v150h-32z" />
          <path d="M159 136h22v70h-22z" fill="white" opacity=".55" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((stripe) => (
            <path
              key={stripe}
              d={`M${10 + stripe * 22.5} 112h22.5v18a11.25 11.25 0 0 1-22.5 0z`}
              fill={stripe % 2 ? 'white' : undefined}
            />
          ))}
        </g>
      </svg>
      <span className="absolute inset-x-[4%] bottom-[51.7%] flex h-[15.2%] items-center justify-center">
        <span
          className="line-clamp-3 text-center leading-none font-semibold wrap-anywhere text-white"
          style={{ fontSize: `${signSize(name)}cqw` }}
        >
          {name}
        </span>
      </span>
    </span>
  )
}
