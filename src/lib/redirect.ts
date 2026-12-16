// Only return to a market page after authentication.
const destinations = new Set(['/funding-rate', '/funding-rate/trend', '/symbols'])

export function marketRedirect(value: string | null) {
  return value && destinations.has(value) ? value : '/'
}
