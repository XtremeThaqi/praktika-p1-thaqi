import Icon from './Icon'

export default function ListSearch({ label, value, onChange }) {
  return (
    <label className="relative w-full min-w-0 sm:w-auto sm:min-w-60 sm:flex-1">
      <span className="sr-only">{label}</span>
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-6 -translate-y-1/2" />
      <input className="field pl-12" placeholder={label} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}
