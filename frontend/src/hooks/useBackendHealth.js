import { useCallback, useEffect, useState } from 'react'
import { fetchHealthStatus } from '../services/api'

export function useBackendHealth() {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastChecked, setLastChecked] = useState(null)

  const checkHealth = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchHealthStatus()
      setHealth(result.data)
      setLastChecked(new Date())
    } catch (err) {
      setHealth(null)
      setError(
        err.message || 'Unable to reach MaintAI backend API. Ensure FastAPI is running.'
      )
      setLastChecked(new Date())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    checkHealth()
  }, [checkHealth])

  return { health, loading, error, lastChecked, refresh: checkHealth }
}
