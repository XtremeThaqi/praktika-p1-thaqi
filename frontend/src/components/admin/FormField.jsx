// A label with its input (the children) and the error message under it.
export default function FormField({ label, error, children }) {
  return (
    <label className="text-sm font-semibold">
      {label}
      {children}
      {error && <span className="mt-2 block text-red-900">{error}</span>}
    </label>
  )
}
