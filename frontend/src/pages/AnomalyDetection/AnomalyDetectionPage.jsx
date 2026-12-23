import { Loader2, Play, ShieldAlert } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import {
  detectAnomalyMlApi,
  getAnomalies,
  getMachines,
} from '../../services/api'

export default function AnomalyDetectionPage() {
  const [machines, setMachines] = useState([])
  const [selectedMachineId, setSelectedMachineId] = useState('')
  const [anomalies, setAnomalies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [inputs, setInputs] = useState({
    air_temperature: 25.0,
    process_temperature: 36.0,
    rotational_speed: 1500,
    torque: 40.0,
    tool_wear: 50,
  })
  const [submitting, setSubmitting] = useState(false)
  const [detectResult, setDetectResult] = useState(null)
  const [detectError, setDetectError] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [mRes, aRes] = await Promise.all([
        getMachines({ page: 1, page_size: 100 }),
        getAnomalies({ page: 1, page_size: 20 }),
      ])
      const mItems = mRes.items || []
      setMachines(mItems)
      if (mItems.length > 0 && !selectedMachineId) {
        setSelectedMachineId(String(mItems[0].id))
      }
      setAnomalies(aRes.items || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load anomaly records.')
    } finally {
      setLoading(false)
    }
  }, [selectedMachineId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleDetect = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setDetectError('')
    try {
      const res = await detectAnomalyMlApi({
        machine_id: selectedMachineId ? Number(selectedMachineId) : null,
        air_temperature: Number(inputs.air_temperature),
        process_temperature: Number(inputs.process_temperature),
        rotational_speed: Number(inputs.rotational_speed),
        torque: Number(inputs.torque),
        tool_wear: Number(inputs.tool_wear),
        save_record: Boolean(selectedMachineId),
      })
      setDetectResult(res)
      if (res.saved_anomaly_id) {
        await loadData()
      }
    } catch (err) {
      setDetectError(err.response?.data?.detail || 'Anomaly detection failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Anomaly Detection"
        subtitle="Run unsupervised Isolation Forest detection on sensor readings and inspect flagged anomalies in MySQL."
        badge="Isolation Forest Connected"
      />

      {error && <ErrorState title="Load Error" message={error} onRetry={loadData} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Latest Anomaly Score"
          value={detectResult ? detectResult.anomaly_score : '—'}
          subtitle={detectResult ? detectResult.status : 'Run detection below'}
          icon={ShieldAlert}
          tone={detectResult?.anomaly_detected ? 'red' : 'blue'}
        />
        <StatCard
          title="Recorded Anomalies"
          value={anomalies.length}
          subtitle="Stored in MySQL"
          tone="amber"
        />
        <StatCard
          title="Open Anomalies"
          value={anomalies.filter((a) => a.status === 'open').length}
          subtitle="Awaiting review"
          tone="red"
        />
      </div>

      <form
        onSubmit={handleDetect}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
      >
        <h3 className="text-sm font-semibold text-slate-900">
          Run Isolation Forest Check
        </h3>
        {detectError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{detectError}</p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="block text-xs font-medium text-slate-700">Machine</label>
            <select
              value={selectedMachineId}
              onChange={(e) => setSelectedMachineId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
            >
              <option value="">Standalone</option>
              {machines.map((m) => (
                <option key={m.id} value={m.id}>{m.machine_code}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Air Temp (°C)</label>
            <input type="number" step="0.1" value={inputs.air_temperature} onChange={(e) => setInputs({ ...inputs, air_temperature: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Process Temp (°C)</label>
            <input type="number" step="0.1" value={inputs.process_temperature} onChange={(e) => setInputs({ ...inputs, process_temperature: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Speed (RPM)</label>
            <input type="number" step="1" value={inputs.rotational_speed} onChange={(e) => setInputs({ ...inputs, rotational_speed: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Torque (Nm)</label>
            <input type="number" step="0.1" value={inputs.torque} onChange={(e) => setInputs({ ...inputs, torque: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Tool Wear (min)</label>
            <input type="number" step="1" value={inputs.tool_wear} onChange={(e) => setInputs({ ...inputs, tool_wear: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Detect Anomaly
          </button>

          {detectResult && (
            <div className="flex items-center gap-2 text-xs">
              <StatusBadge
                status={detectResult.status}
                variant={detectResult.anomaly_detected ? 'critical' : 'healthy'}
              />
              <span className="text-slate-600">
                Score: <strong>{detectResult.anomaly_score}</strong> ({detectResult.score_interpretation})
              </span>
            </div>
          )}
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">
          Anomaly History (MySQL)
        </h3>
        {loading ? (
          <LoadingState message="Loading anomalies..." />
        ) : anomalies.length === 0 ? (
          <EmptyState
            title="No anomalies recorded in MySQL"
            description="Anomalies detected on registered machines will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Machine ID</th>
                  <th className="px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">Description</th>
                  <th className="px-3 py-2.5">Severity</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Detected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {anomalies.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-700">
                      #{a.machine_id}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs">{a.anomaly_score ?? '—'}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-700">{a.description}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={a.severity} /></td>
                    <td className="px-3 py-2.5"><StatusBadge status={a.status} showDot={false} /></td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {new Date(a.detected_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
