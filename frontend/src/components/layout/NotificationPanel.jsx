import { Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatusBadge from '../common/StatusBadge'

export default function NotificationPanel({
  alerts,
  onMarkRead,
  onMarkAllRead,
  onClose,
}) {
  const unreadCount = alerts.filter((a) => a.status === 'open').length

  return (
    <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-blue-600" />
          <span className="text-sm font-semibold text-slate-900">
            Alerts &amp; Notifications
          </span>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Acknowledge all
          </button>
        )}
      </div>

      <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
        {alerts.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No alerts recorded in MySQL.
          </p>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              onClick={() => onMarkRead(alert.id)}
              className={`px-4 py-3 transition hover:bg-slate-50 cursor-pointer ${
                alert.status === 'open' ? 'bg-blue-50/30' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  Machine #{alert.machine_id} · {alert.alert_type}
                </span>
                <StatusBadge status={alert.severity} showDot={false} />
              </div>
              <p className="mt-1 text-xs text-slate-600">{alert.message}</p>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span>{new Date(alert.created_at).toLocaleString()}</span>
                <span className="font-medium text-blue-600">{alert.status}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="border-t border-slate-100 px-4 py-2.5 text-center">
        <Link
          to="/machines"
          onClick={onClose}
          className="text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          Inspect Machine Fleet →
        </Link>
      </div>
    </div>
  )
}
