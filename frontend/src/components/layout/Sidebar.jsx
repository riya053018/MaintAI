import {
  Activity,
  BarChart3,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileBarChart2,
  Gauge,
  History,
  LayoutDashboard,
  Radio,
  ServerCog,
  Settings,
  ShieldAlert,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export const SIDEBAR_NAV_ITEMS = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Machines', path: '/machines', icon: ServerCog },
  { label: 'Sensor Monitoring', path: '/sensors', icon: Radio },
  { label: 'Failure Prediction', path: '/failure-prediction', icon: Activity },
  { label: 'Anomaly Detection', path: '/anomaly-detection', icon: ShieldAlert },
  { label: 'Remaining Useful Life', path: '/rul', icon: Gauge },
  { label: 'Explainable AI', path: '/explainability', icon: BrainCircuit },
  { label: 'Maintenance', path: '/maintenance', icon: Wrench },
  { label: 'Prediction History', path: '/history', icon: History },
  { label: 'Reports', path: '/reports', icon: FileBarChart2 },
  { label: 'Model Performance', path: '/model-performance', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings },
]

export default function Sidebar({
  isOpen,
  onClose,
  collapsed,
  onToggleCollapse,
}) {
  const { isAdmin } = useAuth()
  const navItems = isAdmin
    ? [
        ...SIDEBAR_NAV_ITEMS.slice(0, 11),
        { label: 'User Management', path: '/users', icon: Users },
        SIDEBAR_NAV_ITEMS[11],
      ]
    : SIDEBAR_NAV_ITEMS

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-slate-900 text-slate-200 transition-all duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'} w-64`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          <NavLink
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
              <Cpu className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="text-base font-bold tracking-tight text-white">
                  Maint<span className="text-blue-400">AI</span>
                </span>
                <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Predictive Ops
                </p>
              </div>
            )}
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:inline-flex cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          aria-label="Main Navigation"
        >
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  } ${collapsed ? 'justify-center px-2' : ''}`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-slate-800 p-3">
          {!collapsed ? (
            <div className="rounded-lg bg-slate-800/70 p-3">
              <p className="text-xs font-semibold text-white">MaintAI Platform</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Phase 2 · Frontend UI/UX
              </p>
            </div>
          ) : (
            <div className="text-center text-[10px] font-semibold text-slate-400">
              v1.0
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
