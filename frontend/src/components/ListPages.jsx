export default function ListPages({ result, onChange }) {
  const { current_page: page, last_page: lastPage } = result
  if (lastPage <= 1) return null
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <button type="button" className="button-secondary min-h-12 text-base" disabled={page <= 1} onClick={() => onChange(page - 1)}>Faqja e mëparshme</button>
      <span>Faqja {page} nga {lastPage}</span>
      <button type="button" className="button-secondary min-h-12 text-base" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>Faqja tjetër</button>
    </div>
  )
}
