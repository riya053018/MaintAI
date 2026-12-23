import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import FilterDropdown from '../../components/common/FilterDropdown'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import {
  getAnomalies,
  getMachines,
  getMaintenanceRecords,
  getModelPerformanceApi,
  getPredictions,
} from '../../services/api'
import { downloadCsv } from '../../utils/csvExport'

export default function ReportsPage() {
  const [machines, setMachines] = useState([])
  const [predictions, setPredictions] = useState([])
  const [anomalies, setAnomalies] = useState([])
  const [maintenance, setMaintenance] = useState([])
  const [bestModelName, setBestModelName] = useState('XGBoost')
  const [selectedMachine, setSelectedMachine] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      getMachines({ page: 1, page_size: 100 }),
      getPredictions({ page: 1, page_size: 100 }),
      getAnomalies({ page: 1, page_size: 100 }),
      getMaintenanceRecords({ page: 1, page_size: 100 }),
      getModelPerformanceApi(),
    ])
      .then(([mRes, pRes, aRes, mntRes, perfRes]) => {
        setMachines(mRes.items || [])
        setPredictions(pRes.items || [])
        setAnomalies(aRes.items || [])
        setMaintenance(mntRes.items || [])
        if (perfRes?.failure_classification?.best_model?.best_model_name) {
          setBestModelName(perfRes.failure_classification.best_model.best_model_name)
        }
      })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to load report data from MySQL.')
      })
      .finally(() => setLoading(false))
  }, [])

  const scopedMachines =
    selectedMachine === 'All'
      ? machines
      : machines.filter((m) => String(m.id) === selectedMachine)

  const scopedPredictions =
    selectedMachine === 'All'
      ? predictions
      : predictions.filter((p) => String(p.machine_id) === selectedMachine)

  const scopedAnomalies =
    selectedMachine === 'All'
      ? anomalies
      : anomalies.filter((a) => String(a.machine_id) === selectedMachine)

  const scopedMaintenance =
    selectedMachine === 'All'
      ? maintenance
      : maintenance.filter((t) => String(t.machine_id) === selectedMachine)

  const handleDownloadCsv = () => {
    const headers = [
      'ID',
      'Machine Code',
      'Machine Name',
      'Category',
      'Location',
      'Operational Status',
      'Installation Date',
    ]
    const rows = scopedMachines.map((m) => [
      m.id,
      m.machine_code,
      m.machine_name,
      m.machine_type,
      m.location,
      m.operational_status,
      m.installation_date,
    ])
    downloadCsv(`maintai-report-${selectedMachine.toLowerCase()}.csv`, headers, rows)
  }

  if (loading) return <LoadingState message="Loading live MySQL report summary..." />
  if (error) return <ErrorState title="Report Load Error" message={error} />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports &amp; Export"
        subtitle="Operational summaries derived from MySQL and exportable as CSV."
        actions={
          <button
            type="button"
            disabled={scopedMachines.length === 0}
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Download CSV
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <FilterDropdown
          label="Machine"
          value={selectedMachine}
          onChange={setSelectedMachine}
          options={[
            { value: 'All', label: 'All Machines' },
            ...machines.map((m) => ({
              value: String(m.id),
              label: `${m.machine_code} — ${m.machine_name}`,
            })),
          ]}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Machines"
          value={scopedMachines.length}
          subtitle={`${scopedMachines.filter((m) => m.operational_status === 'healthy').length} healthy`}
          tone="green"
        />
        <StatCard
          title="Predictions"
          value={scopedPredictions.length}
          subtitle="Stored in MySQL"
          tone="blue"
        />
        <StatCard
          title="Anomalies"
          value={scopedAnomalies.length}
          subtitle="Stored in MySQL"
          tone="amber"
        />
        <StatCard
          title="Maintenance"
          value={scopedMaintenance.length}
          subtitle={`${scopedMaintenance.filter((t) => t.status === 'pending').length} pending`}
          tone="slate"
        />
        <StatCard
          title="Active Classifier"
          value={bestModelName}
          subtitle="Phase 6 AI4I"
          tone="blue"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Machine Health Export Preview (MySQL)
        </h3>
        {scopedMachines.length === 0 ? (
          <EmptyState title="No machines available to export" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Code</th>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Location</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Installed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedMachines.map((m) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold">{m.machine_code}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">{m.machine_name}</td>
                    <td className="px-3 py-2.5 text-slate-600">{m.machine_type}</td>
                    <td className="px-3 py-2.5 text-slate-600">{m.location}</td>
                    <td className="px-3 py-2.5">{m.operational_status}</td>
                    <td className="px-3 py-2.5">{m.installation_date}</td>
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
