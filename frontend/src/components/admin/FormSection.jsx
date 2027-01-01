// One part of the business form that opens and closes with a click on its heading.
export default function FormSection({ name, title, open, onToggle, children }) {
  return (
    <section className="card p-4 sm:p-6">
      <h2>
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-display text-xl text-forest focus-visible:outline-2 focus-visible:outline-forest sm:text-2xl"
          aria-expanded={open}
          aria-controls={`section-${name}`}
          onClick={onToggle}
        >
          {title} <span aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
      </h2>
      {open && (
        <div id={`section-${name}`} className="mt-4">
          {children}
        </div>
      )}
    </section>
  )
}
