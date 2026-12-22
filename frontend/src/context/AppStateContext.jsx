import { createContext, useContext, useState } from 'react'
import {
  INITIAL_ALERTS,
  INITIAL_MACHINES,
  INITIAL_MAINTENANCE_TASKS,
} from '../utils/demoData'

const AppStateContext = createContext(null)

export function AppStateProvider({ children }) {
  const [machines, setMachines] = useState(INITIAL_MACHINES)
  const [alerts, setAlerts] = useState(INITIAL_ALERTS)
  const [maintenanceTasks, setMaintenanceTasks] = useState(INITIAL_MAINTENANCE_TASKS)

  const [preferences, setPreferences] = useState({
    displayName: 'Demo Plant Operator',
    roleLabel: 'Reliability Engineer (Demo)',
    email: 'operator@maintai.demo',
    compactTables: false,
    showDemoBanner: true,
    emailAlerts: true,
    criticalPushAlerts: true,
    weeklyDigest: false,
    themePreference: 'Industrial Light (Default)',
  })

  const addMachine = (machine) => {
    setMachines((prev) => [machine, ...prev])
  }

  const updateMachine = (updated) => {
    setMachines((prev) => prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)))
  }

  const deleteMachine = (id) => {
    setMachines((prev) => prev.filter((m) => m.id !== id))
  }

  const addMaintenanceTask = (task) => {
    setMaintenanceTasks((prev) => [task, ...prev])
  }

  const updateMaintenanceTask = (updated) => {
    setMaintenanceTasks((prev) =>
      prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
    )
  }

  const markAlertRead = (id) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)))
  }

  const markAllAlertsRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })))
  }

  return (
    <AppStateContext.Provider
      value={{
        machines,
        addMachine,
        updateMachine,
        deleteMachine,
        alerts,
        markAlertRead,
        markAllAlertsRead,
        maintenanceTasks,
        addMaintenanceTask,
        updateMaintenanceTask,
        preferences,
        setPreferences,
      }}
    >
      {children}
    </AppStateContext.Provider>
  )
}

export function useAppState() {
  const ctx = useContext(AppStateContext)
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider')
  }
  return ctx
}
