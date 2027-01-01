function errorMessage(status) {
  if (status === 422) return 'Filtrat nuk janë të vlefshëm. Pastroji dhe provo përsëri.'
  if (status === 404) return 'Ky profil nuk ekziston ose nuk është më i publikuar.'
  return 'Të dhënat nuk u ngarkuan. Provo përsëri.'
}

export async function getJson(path, signal) {
  let response
  try {
    response = await fetch(path, {
      headers: { Accept: 'application/json' },
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Lidhja me katalogun nuk u realizua. Provo përsëri.')
  }
  if (!response.ok) {
    const error = new Error(errorMessage(response.status))
    error.status = response.status
    throw error
  }
  try {
    return await response.json()
  } catch {
    throw new Error('Përgjigjja nuk mund të lexohet. Provo përsëri.')
  }
}

export function safeWebsite(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}
