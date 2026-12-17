const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

// POST the trip request and return the parsed JSON response.
// Throws an Error with a readable message when the server reports a failure.
export async function planTrip(payload) {
  const response = await fetch(`${API_URL}/api/plan/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(body.detail || `Request failed with status ${response.status}`)
  }
  return body
}
