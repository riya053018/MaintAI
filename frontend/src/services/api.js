import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Fetch backend health and database connection status from GET /api/health.
 * Handles both HTTP 200 (healthy) and HTTP 503 (degraded / database failed)
 * so the UI can display the exact backend-reported status.
 */
export async function fetchHealthStatus() {
  try {
    const response = await apiClient.get('/api/health')
    return {
      reachable: true,
      httpStatus: response.status,
      data: response.data,
    }
  } catch (error) {
    if (error.response && error.response.data) {
      return {
        reachable: true,
        httpStatus: error.response.status,
        data: error.response.data,
      }
    }
    throw error
  }
}
