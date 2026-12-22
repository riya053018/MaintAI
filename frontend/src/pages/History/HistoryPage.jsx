import { ChevronLeft, ChevronRight, Eye } from 'lucide-react'
import { useMemo, useState } from 'react'
import DemoBanner from '../../components/common/DemoBanner'
import FilterDropdown from '../../components/common/FilterDropdown'
import Modal from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import SearchBar from '../../components/common/SearchBar'
import { EmptyState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import { useAppState } from '../../context/AppStateContext'
import { DEMO_PREDICTION_HISTORY } from '../../utils/demoData'

export default function HistoryPage() {
  const { machines } = useAppState()
  const [search, setSearch] = useState('')
  const [machineFilter, setMachineFilter] = useState('All')
  const [riskFilter, setRiskFilter] = useState('All')
  const [dateFilter, setDateFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const pageSize = 4

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return DEMO_PREDICTION_HISTORY.filter((item) => {
      const matchesSearch =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.machineId.toLowerCase().includes(q) ||
        item.machineName.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q)
      const matchesMachine = machineFilter === 'All' || item.machineId === machineFilter
      const matchesRisk = riskFilter === 'All' || item.riskCategory === riskFilter
      const matchesDate = !dateFilter || item.date.startsWith(dateFilter)
      return matchesSearch && matchesMachine && matchesRisk && matchesDate
    })
  }, [search, machineFilter, riskFilter, dateFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prediction History"
        subtitle="Audit log of equipment failure prediction runs and risk classifications."
        badge="Demo Data"
      />

      <DemoBanner
        title="Demonstration History"
        message="Records below illustrate the prediction audit log format. Actual inference history will populate from MySQL after Phase 3 model integration."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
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
              ...machines.map((m) => ({ value: m.id, label: m.id })),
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
              { value: 'Healthy', label: 'Healthy' },
              { value: 'Warning', label: 'Warning' },
              { value: 'Critical', label: 'Critical' },
            ]}
          />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by date"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          />
        </div>
      </div>

      {paginated.length === 0 ? (
        <EmptyState title="No prediction records match your filters" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Machine ID</th>
                  <th className="px-4 py-3">Prediction Date</th>
                  <th className="px-4 py-3">Predicted Result</th>
                  <th className="px-4 py-3">Risk Category</th>
                  <th className="px-4 py-3">Model Version</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {row.machineId}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{row.date}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-900">{row.result}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.riskCategory} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{row.modelVersion}</td>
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
              Page {currentPage} of {totalPages} ({filtered.length} records)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={currentPage === totalPages}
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
        title={`Prediction Record ${selectedRecord?.id || ''}`}
      >
        {selectedRecord && (
          <div className="space-y-3 text-xs text-slate-700">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-slate-900">
                {selectedRecord.machineId} · {selectedRecord.machineName}
              </span>
              <StatusBadge status={selectedRecord.riskCategory} />
            </div>
            <p>
              <strong>Date:</strong> {selectedRecord.date}
            </p>
            <p>
              <strong>Result:</strong> {selectedRecord.result}
            </p>
            <p>
              <strong>Model:</strong> {selectedRecord.modelVersion}
            </p>
            <p className="rounded-lg bg-slate-50 p-3 text-slate-600">
              {selectedRecord.notes}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
