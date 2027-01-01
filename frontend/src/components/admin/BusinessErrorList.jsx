import { days, fieldForError } from '../../lib/businessForm'
import { socialLabel } from '../../lib/format'

const fieldLabels = {
  name: 'Emri',
  description: 'Përshkrimi',
  category_id: 'Kategoria',
  settlement_id: 'Vendbanimi',
  phone: 'Telefoni',
  address: 'Adresa',
  latitude: 'Gjerësia gjeografike',
  longitude: 'Gjatësia gjeografike',
  location_verified: 'Konfirmimi i vendndodhjes',
  services: 'Shërbimet',
  is_featured: 'I veçuar',
  image: 'Imazhi',
  alt_text: 'Përshkrimi alternativ',
  email: 'Emaili',
  website: 'Website',
}

function fieldLabel(field) {
  if (fieldLabels[field]) return fieldLabels[field]
  if (field.startsWith('hours-')) {
    const day = Number(field.split('-')[1])
    return `${days[day]} — orari`
  }
  if (field.startsWith('social_links-')) return socialLabel(field.slice('social_links-'.length))
  return field.replaceAll('-', ' ')
}

// All errors above the form; a click on one opens its section and moves the focus there.
export default function BusinessErrorList({ errors, hours, onSelect }) {
  if (Object.keys(errors).length === 0) return null
  return (
    <div role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-red-950">
      <p className="font-semibold">Kontrolloni fushat e shënuara më poshtë.</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {Object.entries(errors).map(([key, messages]) => {
          const field = fieldForError(key, hours)
          return (
            <li key={key}>
              <button type="button" className="text-left underline" onClick={() => onSelect(field)}>
                {fieldLabel(field)}: {messages[0]}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
