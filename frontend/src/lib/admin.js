// The server answered, but the answer is not JSON. The work may still be done.
export const unreadableAnswer = 'Përgjigjja nuk mund të lexohet. Provoni përsëri.'

// 401: the session ended. 403: the account is not an administrator.
export function isSessionProblem(problem) {
  return problem.status === 401 || problem.status === 403
}

// All field errors in one text, for pages that have no fields to show them at.
export function fullErrorMessage(problem) {
  const fieldMessages = Object.values(problem.errors || {}).flat()
  return fieldMessages.join(' ') || problem.message
}

function csrfToken() {
  const cookie = document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='))

  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : null
}

function requestHeaders(options) {
  const headers = { Accept: 'application/json' }
  // For FormData the browser writes the Content-Type itself, with the boundary.
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  if (options.method && options.method !== 'GET') {
    headers['X-XSRF-TOKEN'] = csrfToken() || ''
  }
  return headers
}

function errorMessage(status, serverMessage) {
  if (status === 401) return 'Sesioni ka përfunduar. Hyni përsëri.'
  if (status === 403) return 'Nuk keni qasje në administrim.'
  if (status === 419) return 'Sesioni ka skaduar. Rifreskoni faqen dhe provoni përsëri.'
  if (status === 429) return 'Shumë përpjekje për hyrje. Prisni pak dhe provoni përsëri.'
  if (status === 422) return serverMessage || 'Të dhënat nuk janë të vlefshme.'
  if (status === 409) {
    return serverMessage || 'Ky zë përdoret nga biznese dhe nuk mund të fshihet.'
  }
  return 'Kërkesa nuk u realizua. Provoni përsëri.'
}

export async function adminRequest(path, options = {}) {
  let response

  try {
    response = await fetch(path, {
      ...options,
      credentials: 'include',
      cache: 'no-store',
      headers: requestHeaders(options),
    })
  } catch {
    throw new Error('Lidhja me serverin nuk u realizua. Provoni përsëri.')
  }

  if (!response.ok) {
    let details = {}
    try {
      details = await response.json()
    } catch {
      // A server error may not contain JSON.
    }
    const error = new Error(errorMessage(response.status, details.message))
    error.status = response.status
    error.errors = details.errors || {}
    throw error
  }

  try {
    return await response.json()
  } catch {
    throw new Error(unreadableAnswer)
  }
}

export async function loginAdmin(email, password) {
  let csrfResponse
  try {
    csrfResponse = await fetch('/sanctum/csrf-cookie', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new Error('Lidhja me serverin nuk u realizua. Provoni përsëri.')
  }

  if (!csrfResponse.ok || !csrfToken()) {
    throw new Error('Hyrja nuk u përgatit. Rifreskoni faqen dhe provoni përsëri.')
  }

  return adminRequest('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function logoutAdmin() {
  return adminRequest('/api/admin/logout', { method: 'POST' })
}
