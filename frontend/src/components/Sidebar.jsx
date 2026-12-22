import {
  Activity,
  Cpu,
  Gauge,
  LayoutDashboard,
  Radio,
  ShieldAlert,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '../utils/constants'

const ICON_MAP = {
  overview: LayoutDashboard,
  equipment: Cpu,
  sensors: Radio,
  predictions: Activity,
  anomalies: ShieldAlert,
  rul: Gauge,
}

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-400">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-100">
                Maint<span className="text-sky-400">AI</span>
              </span>
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Predictive Ops
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main Navigation">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Modules
          </p>

          {NAV_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.id] || LayoutDashboard
            if (item.status === 'active') {
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-500/25'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                </NavLink>
              )
            }

            return (
              <div
                key={item.id}
                aria-disabled="true"
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 cursor-not-allowed select-none"
                title="Planned for future phase"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-slate-600" />
                  {item.label}
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  Planned
                </span>
              </div>
            )
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs font-medium text-slate-300">Phase 1 Foundation</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Environment &amp; API scaffolding active. ML modules scheduled for later phases.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
