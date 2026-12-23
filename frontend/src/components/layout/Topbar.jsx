import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getAlerts, updateAlertStatusApi } from '../../services/api'
import NotificationPanel from './NotificationPanel'

const ROUTE_META = {
  '/dashboard': { title: 'Overview Dashboard', section: 'Monitoring' },
  '/machines': { title: 'Machine Management', section: 'Assets' },
  '/sensors': { title: 'Sensor Monitoring', section: 'Telemetry' },
  '/failure-prediction': { title: 'Failure Prediction', section: 'ML Preview' },
  '/anomaly-detection': { title: 'Anomaly Detection', section: 'ML Preview' },
  '/rul': { title: 'Remaining Useful Life', section: 'ML Preview' },
  '/explainability': { title: 'Explainable AI', section: 'ML Preview' },
  '/maintenance': { title: 'Maintenance Management', section: 'Operations' },
  '/history': { title: 'Prediction History', section: 'Records' },
  '/reports': { title: 'Reports & Export', section: 'Analytics' },
  '/model-performance': { title: 'Model Performance', section: 'Evaluation' },
  '/users': { title: 'User Management', section: 'Administration' },
  '/settings': { title: 'Settings', section: 'Workspace' },
}

export default function Topbar({ onOpenSidebar }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, isAuthenticated } = useAuth()
  const [alerts, setAlerts] = useState([])

  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const unreadCount = alerts.filter((a) => a.status === 'open').length

  useEffect(() => {
    if (!isAuthenticated) return
    getAlerts({ page: 1, page_size: 10 })
      .then((res) => setAlerts(res.items || []))
      .catch(() => {})
  }, [isAuthenticated, location.pathname])

  const markAlertRead = async (id) => {
    try {
      const updated = await updateAlertStatusApi(id, 'acknowledged')
      setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)))
    } catch {
      // Ignore if already acknowledged
    }
  }

  const markAllAlertsRead = async () => {
    const openAlerts = alerts.filter((a) => a.status === 'open')
    await Promise.all(
      openAlerts.map((a) => updateAlertStatusApi(a.id, 'acknowledged').catch(() => null))
    )
    setAlerts((prev) =>
      prev.map((a) => (a.status === 'open' ? { ...a, status: 'acknowledged' } : a))
    )
  }

  const isMachineDetail = location.pathname.startsWith('/machines/')
  const meta = isMachineDetail
    ? { title: 'Machine Details', section: 'Assets' }
    : ROUTE_META[location.pathname] || { title: 'MaintAI', section: 'Platform' }

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    navigate(`/machines?q=${encodeURIComponent(searchQuery.trim())}`)
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 lg:hidden cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
            <span>MaintAI</span>
            <ChevronRight className="h-3 w-3" />
            <span>{meta.section}</span>
            {isMachineDetail && (
              <>
                <ChevronRight className="h-3 w-3" />
                <Link to="/machines" className="hover:text-blue-600">
                  Machines
                </Link>
              </>
            )}
          </div>
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="hidden md:block relative w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search machines..."
            aria-label="Global machine search"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </form>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <NotificationPanel
              alerts={alerts}
              onMarkRead={markAlertRead}
              onMarkAllRead={markAllAlertsRead}
              onClose={() => setNotifOpen(false)}
            />
          )}
        </div>

        <Link
          to="/settings"
          title="Settings"
          aria-label="Settings"
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          <Settings className="h-4 w-4" />
        </Link>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50 cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-slate-900 leading-none">
                {user?.full_name || 'Authenticated User'}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500 leading-none">
                {user?.role || 'Operator'}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="border-b border-slate-100 pb-2.5">
                <p className="text-xs font-semibold text-slate-900">
                  {user?.full_name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                <span className="mt-1.5 inline-block rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                  Role: {user?.role}
                </span>
              </div>
              <div className="pt-2 space-y-1">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Profile &amp; Preferences
                </Link>
                <Link
                  to="/reports"
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Export Reports
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    setProfileOpen(false)
                    await logout()
                    navigate('/login', { replace: true })
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
