// A browser timer can't wait longer than this (about 24 days): with more it fires at once.
const longestTimer = 2147483647

export function remainingAdvertisementTime(advertisement, requestElapsedMs) {
  const end = Date.parse(advertisement.expires_at)
  const server = Date.parse(advertisement.server_time)
  if (!Number.isFinite(end) || !Number.isFinite(server)) return 0
  return Math.min(longestTimer, Math.max(0, end - server - requestElapsedMs))
}
