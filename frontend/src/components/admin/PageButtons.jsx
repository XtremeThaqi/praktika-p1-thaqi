// "page" is the number in the address bar; "list" is the answer of the server.
export default function PageButtons({ page, list, onChange }) {
  if (list.last_page <= 1) return null
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <button
        type="button"
        className="button-secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Faqja e mëparshme
      </button>
      <span className="text-sm">
        Faqja {list.current_page} nga {list.last_page}
      </span>
      <button
        type="button"
        className="button-secondary"
        disabled={page >= list.last_page}
        onClick={() => onChange(page + 1)}
      >
        Faqja tjetër
      </button>
    </div>
  )
}
