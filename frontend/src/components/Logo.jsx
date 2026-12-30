import Icon from './Icon'
import Link from './Link'

export default function Logo({ navigate, href = '/', note }) {
  return (
    <Link
      href={href}
      navigate={navigate}
      className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg text-[1.1875rem] leading-[1.1] font-bold"
    >
      <Icon name="shop" className="size-7.5 shrink-0" />
      <span className="min-w-0">
        Bizneset e Lipjanit
        {note && <span className="mt-0.5 block text-sm font-medium">{note}</span>}
      </span>
    </Link>
  )
}
