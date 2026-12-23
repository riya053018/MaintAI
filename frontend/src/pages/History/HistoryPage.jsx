import { ChevronLeft, ChevronRight, Eye } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import FilterDropdown from '../../components/common/FilterDropdown'
import Modal from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import SearchBar from '../../components/common/SearchBar'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import { getMachines, getPredictions } from '../../services/api'

export default function HistoryPage() {
  const [machines, setMachines] = useState([])
  const [records, setRecords] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [machineFilter, setMachineFilter] = useState('All')
  const [riskFilter, setRiskFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const pageSize = 10

  useEffect(() => {
    getMachines({ page: 1, page_size: 100 })
      .then((res) => setMachines(res.items || []))
      .catch(() => {})
  }, [])

  const loadHistory = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page, page_size: pageSize }
      if (machineFilter !== 'All') params.machine_id = Number(machineFilter)
      if (riskFilter !== 'All') params.risk_category = riskFilter
      const res = await getPredictions(params)
      setRecords(res.items || [])
      setTotal(res.total || 0)
      setTotalPages(res.total_pages || 1)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load prediction history.')
    } finally {
      setLoading(false)
    }
  }, [page, machineFilter, riskFilter])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return records
    return records.filter(
      (item) =>
        String(item.id).includes(q) ||
        String(item.machine_id).includes(q) ||
        item.predicted_result.toLowerCase().includes(q) ||
        item.model_name.toLowerCase().includes(q)
    )
  }, [records, search])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prediction History"
        subtitle="Audit log of stored machine failure prediction runs from MySQL."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search prediction ID, machine, or result..."
          className="w-full lg:w-72"
        />

        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Machine"
            value={machineFilter}
            onChange={(v) => {
              setMachineFilter(v)
              setPage(1)
            }}
            options={[
              { value: 'All', label: 'All Machines' },
              ...machines.map((m) => ({ value: String(m.id), label: m.machine_code })),
            ]}
          />
          <FilterDropdown
            label="Risk"
            value={riskFilter}
            onChange={(v) => {
              setRiskFilter(v)
              setPage(1)
            }}
            options={[
              { value: 'All', label: 'All Risks' },
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading prediction history from MySQL..." />
      ) : error ? (
        <ErrorState title="Load Error" message={error} onRetry={loadHistory} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No prediction records found"
          description="Run a failure prediction for a registered machine to record history."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Machine ID</th>
                  <th className="px-4 py-3">Prediction Date</th>
                  <th className="px-4 py-3">Predicted Result</th>
                  <th className="px-4 py-3">Probability</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Model</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      #{row.machine_id}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(row.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-900">
                      {row.predicted_result}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {row.failure_probability !== null ? `${(row.failure_probability * 100).toFixed(2)}%` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.risk_category} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {row.model_name} ({row.model_version})
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {page} of {totalPages} ({total} records)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={`Prediction Record #${selectedRecord?.id || ''}`}
      >
        {selectedRecord && (
          <div className="space-y-3 text-xs text-slate-700">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-slate-900">
                Machine #{selectedRecord.machine_id}
              </span>
              <StatusBadge status={selectedRecord.risk_category} />
            </div>
            <p><strong>Date:</strong> {new Date(selectedRecord.created_at).toLocaleString()}</p>
            <p><strong>Result:</strong> {selectedRecord.predicted_result}</p>
            <p><strong>Probability:</strong> {selectedRecord.failure_probability ?? '—'}</p>
            <p><strong>Model:</strong> {selectedRecord.model_name} ({selectedRecord.model_version})</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
