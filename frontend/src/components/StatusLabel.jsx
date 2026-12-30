const tones = {
  green: 'bg-success-light text-success',
  yellow: 'bg-warning-light text-warning',
  grey: 'bg-archived-light text-archived',
}

export default function StatusLabel({ tone = 'grey', children }) {
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-sm font-semibold ${tones[tone]}`}>
      {children}
    </span>
  )
}
