import { useRef, useState } from 'react'
import { planTrip } from '../api/tripApi'

// Holds the result of one trip request.
// If a newer request starts before an older one finishes, the older result is ignored.
export function usePlanTrip() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const latestRequest = useRef(0)

  async function run(payload) {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError(null)

    try {
      const result = await planTrip(payload)
      if (requestId === latestRequest.current) setData(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err.message)
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }

  return { data, loading, error, run }
}
