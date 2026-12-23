import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
const TOKEN_STORAGE_KEY = 'maintai_access_token'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function getStoredToken() {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

export function clearStoredToken() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY)
}

let unauthorizedHandler = null
export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

apiClient.interceptors.request.use(
  (config) => {
    const token = getStoredToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const requestUrl = error.config?.url || ''
    const isAuthEndpoint =
      requestUrl.includes('/api/auth/login') ||
      requestUrl.includes('/api/auth/register')

    if (status === 401 && !isAuthEndpoint) {
      clearStoredToken()
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler()
      }
    }
    return Promise.reject(error)
  }
)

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

// ============================================================================
// Authentication & User Management APIs (Phase 4)
// ============================================================================

export const loginApi = (email, password) =>
  apiClient.post('/api/auth/login', { email, password }).then((r) => r.data)

export const registerApi = (fullName, email, password) =>
  apiClient
    .post('/api/auth/register', { full_name: fullName, email, password })
    .then((r) => r.data)

export const getMeApi = () =>
  apiClient.get('/api/auth/me').then((r) => r.data)

export const logoutApi = () =>
  apiClient.post('/api/auth/logout').then((r) => r.data)

export const getUsersApi = (params = {}) =>
  apiClient.get('/api/users', { params }).then((r) => r.data)

export const getUserByIdApi = (userId) =>
  apiClient.get(`/api/users/${userId}`).then((r) => r.data)

export const updateUserRoleApi = (userId, role) =>
  apiClient.patch(`/api/users/${userId}/role`, { role }).then((r) => r.data)

export const updateUserStatusApi = (userId, isActive) =>
  apiClient
    .patch(`/api/users/${userId}/status`, { is_active: isActive })
    .then((r) => r.data)

// ============================================================================
// Phase 3 Domain APIs (ready for full page wiring in Phase 12)
// ============================================================================

// --- Machines ---
export const getMachines = (params = {}) =>
  apiClient.get('/api/machines', { params }).then((r) => r.data)

export const getMachineById = (machineId) =>
  apiClient.get(`/api/machines/${machineId}`).then((r) => r.data)

export const createMachineApi = (payload) =>
  apiClient.post('/api/machines', payload).then((r) => r.data)

export const updateMachineApi = (machineId, payload) =>
  apiClient.put(`/api/machines/${machineId}`, payload).then((r) => r.data)

export const deleteMachineApi = (machineId) =>
  apiClient.delete(`/api/machines/${machineId}`).then((r) => r.data)

// --- Sensor Readings ---
export const getSensorReadings = (params = {}) =>
  apiClient.get('/api/sensors', { params }).then((r) => r.data)

export const getSensorReadingById = (readingId) =>
  apiClient.get(`/api/sensors/${readingId}`).then((r) => r.data)

export const createSensorReading = (payload) =>
  apiClient.post('/api/sensors', payload).then((r) => r.data)

export const getMachineSensors = (machineId, params = {}) =>
  apiClient.get(`/api/sensors/machine/${machineId}`, { params }).then((r) => r.data)

export const getLatestMachineSensor = (machineId) =>
  apiClient.get(`/api/sensors/machine/${machineId}/latest`).then((r) => r.data)

export const getMachineSensorHistory = (machineId, params = {}) =>
  apiClient.get(`/api/sensors/machine/${machineId}/history`, { params }).then((r) => r.data)

// --- Predictions ---
export const getPredictions = (params = {}) =>
  apiClient.get('/api/predictions', { params }).then((r) => r.data)

export const getPredictionById = (predictionId) =>
  apiClient.get(`/api/predictions/${predictionId}`).then((r) => r.data)

export const getMachinePredictions = (machineId, params = {}) =>
  apiClient.get(`/api/predictions/machine/${machineId}`, { params }).then((r) => r.data)

export const createPredictionRecord = (payload) =>
  apiClient.post('/api/predictions', payload).then((r) => r.data)

// --- Anomalies ---
export const getAnomalies = (params = {}) =>
  apiClient.get('/api/anomalies', { params }).then((r) => r.data)

export const getAnomalyById = (anomalyId) =>
  apiClient.get(`/api/anomalies/${anomalyId}`).then((r) => r.data)

export const getMachineAnomalies = (machineId, params = {}) =>
  apiClient.get(`/api/anomalies/machine/${machineId}`, { params }).then((r) => r.data)

export const createAnomalyRecord = (payload) =>
  apiClient.post('/api/anomalies', payload).then((r) => r.data)

export const updateAnomalyStatusApi = (anomalyId, status) =>
  apiClient.patch(`/api/anomalies/${anomalyId}/status`, { status }).then((r) => r.data)

// --- Maintenance ---
export const getMaintenanceRecords = (params = {}) =>
  apiClient.get('/api/maintenance', { params }).then((r) => r.data)

export const getMaintenanceById = (maintenanceId) =>
  apiClient.get(`/api/maintenance/${maintenanceId}`).then((r) => r.data)

export const createMaintenanceRecordApi = (payload) =>
  apiClient.post('/api/maintenance', payload).then((r) => r.data)

export const updateMaintenanceRecordApi = (maintenanceId, payload) =>
  apiClient.put(`/api/maintenance/${maintenanceId}`, payload).then((r) => r.data)

export const updateMaintenanceStatusApi = (maintenanceId, status, resolutionNotes = null) =>
  apiClient
    .patch(`/api/maintenance/${maintenanceId}/status`, {
      status,
      resolution_notes: resolutionNotes,
    })
    .then((r) => r.data)

export const deleteMaintenanceRecordApi = (maintenanceId) =>
  apiClient.delete(`/api/maintenance/${maintenanceId}`).then((r) => r.data)

// --- Alerts ---
export const getAlerts = (params = {}) =>
  apiClient.get('/api/alerts', { params }).then((r) => r.data)

export const getAlertById = (alertId) =>
  apiClient.get(`/api/alerts/${alertId}`).then((r) => r.data)

export const createAlertRecord = (payload) =>
  apiClient.post('/api/alerts', payload).then((r) => r.data)

export const updateAlertStatusApi = (alertId, status) =>
  apiClient.patch(`/api/alerts/${alertId}/status`, { status }).then((r) => r.data)

// --- Dashboard ---
export const getDashboardSummary = () =>
  apiClient.get('/api/dashboard/summary').then((r) => r.data)

export const getDashboardRecentAlerts = (limit = 10) =>
  apiClient.get('/api/dashboard/recent-alerts', { params: { limit } }).then((r) => r.data)

export const getDashboardMachineStatus = (limit = 20) =>
  apiClient.get('/api/dashboard/machine-status', { params: { limit } }).then((r) => r.data)

export const getDashboardRecentActivity = (limit = 15) =>
  apiClient.get('/api/dashboard/recent-activity', { params: { limit } }).then((r) => r.data)

// --- Machine Learning & Explainability (Phase 6, 7, 10 Integration) ---
export const predictFailureMlApi = (payload) =>
  apiClient.post('/api/ml/predict-failure', payload).then((r) => r.data)

export const detectAnomalyMlApi = (payload) =>
  apiClient.post('/api/ml/detect-anomaly', payload).then((r) => r.data)

export const getGlobalShapApi = () =>
  apiClient.get('/api/ml/explainability/global').then((r) => r.data)

export const getModelPerformanceApi = () =>
  apiClient.get('/api/ml/model-performance').then((r) => r.data)
