import {
  Activity,
  Database,
  RefreshCw,
  Server,
  XCircle,
} from 'lucide-react'
import StatusBadge from './common/StatusBadge'

export default function BackendStatusCard({
  health,
  loading,
  error,
  lastChecked,
  onRefresh,
}) {
  return (
    <section
      aria-label="Backend Connection Status"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600">
            <Server className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Live Backend API &amp; Database Connectivity
            </h3>
            <p className="text-xs text-slate-500">
              Connected to FastAPI <code className="rounded bg-slate-100 px-1 py-0.5 text-blue-700">/api/health</code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Checking...' : 'Recheck Connection'}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4">
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-semibold text-rose-900">
                Backend disconnected
              </p>
              <p className="mt-0.5 text-xs text-rose-700">{error}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>API Status</span>
              <Activity className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div className="mt-2">
              <StatusBadge
                status={loading && !health ? 'Checking...' : health?.status || 'Unknown'}
                variant={health?.status === 'healthy' ? 'healthy' : 'warning'}
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Application</span>
              <Server className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {health ? `${health.application} v${health.version}` : '—'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>MySQL Database</span>
              <Database className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div className="mt-2">
              <StatusBadge
                status={
                  loading && !health
                    ? 'Checking...'
                    : health?.database === 'not_configured'
                    ? 'Not Configured'
                    : health?.database || 'Unknown'
                }
              />
            </div>
          </div>
        </div>
      )}

      {health?.database_detail && !error && (
        <p className="mt-3 text-xs text-slate-600">
          <span className="font-medium text-slate-800">Database detail:</span>{' '}
          {health.database_detail}
        </p>
      )}

      {lastChecked && (
        <p className="mt-1.5 text-[11px] text-slate-400">
          Last checked at {lastChecked.toLocaleTimeString()}
        </p>
      )}
    </section>
  )
}
