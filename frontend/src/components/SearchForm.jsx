import { useEffect, useState } from 'react'
import Icon from './Icon'
export default function SearchForm({
  value = '',
  onSearch,
  className = '',
}) {
  const [term, setTerm] = useState(value)
  useEffect(() => setTerm(value), [value])
  return (
    <form
      className={`search-form flex flex-col rounded-[30px] bg-white p-2 sm:flex-row sm:rounded-full ${className}`}
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(term.trim())
      }}
    >
      <label
        className="flex min-w-0 flex-1 items-center gap-2 pr-3 pl-3.5"
        htmlFor="business-search"
      >
        <Icon name="search" className="size-6 shrink-0" />
        <span className="sr-only">Kërko biznes ose shërbim</span>
        <input
          id="business-search"
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Kërko biznes ose shërbim"
          maxLength={200}
          className="min-h-13 w-full min-w-0 bg-transparent placeholder:text-muted sm:text-lg"
        />
      </label>
      <button className="button-primary min-h-14 px-8" type="submit">
        Kërko
      </button>
    </form>
  )
}
