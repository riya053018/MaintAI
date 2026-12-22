import { Layers, ShieldCheck, Wrench } from 'lucide-react'
import BackendStatusCard from '../components/BackendStatusCard'
import { useBackendHealth } from '../hooks/useBackendHealth'
import { PLANNED_MODULES } from '../utils/constants'

export default function LandingDashboard() {
  const { health, loading, error, lastChecked, refresh } = useBackendHealth()

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 sm:p-8 shadow-lg shadow-black/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-md border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              MaintAI Platform Workspace
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
              Welcome to MaintAI
            </h2>
            <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
              Intelligent Industrial Predictive Maintenance and Equipment Health Monitoring
              Platform. This Phase 1 workspace verifies your React frontend, FastAPI backend,
              and MySQL database environment before building telemetry and ML pipelines.
            </p>
          </div>
        </div>
      </section>

      <BackendStatusCard
        health={health}
        loading={loading}
        error={error}
        lastChecked={lastChecked}
        onRefresh={refresh}
      />

      <section aria-label="Planned Platform Modules" className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-sky-400" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Architecture Roadmap
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANNED_MODULES.map((mod) => (
            <div
              key={mod.title}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-slate-700"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-sky-300">
                  <Wrench className="h-3 w-3" />
                  {mod.phase}
                </span>
                <span className="text-[11px] font-medium text-slate-500">Scheduled</span>
              </div>
              <h4 className="mt-3 text-base font-semibold text-slate-100">{mod.title}</h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {mod.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
