import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import FilterDropdown from '../../components/common/FilterDropdown'
import Modal from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import SearchBar from '../../components/common/SearchBar'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import MachineTable from '../../components/machines/MachineTable'
import { useAppState } from '../../context/AppStateContext'
import { useAuth } from '../../context/AuthContext'
import {
  createMachineApi,
  deleteMachineApi,
  getMachines,
  updateMachineApi,
} from '../../services/api'

const EMPTY_FORM = {
  machine_code: '',
  machine_name: '',
  machine_type: 'CNC Machining',
  location: '',
  installation_date: '',
  operational_status: 'healthy',
}

const CATEGORIES = [
  'CNC Machining',
  'Hydraulic Press',
  'Turbine',
  'Robotics',
  'Compressor',
  'Conveyor System',
  'Pump',
]

export default function MachinesPage() {
  const { isAdmin } = useAuth()
  const { preferences } = useAppState()
  const [searchParams, setSearchParams] = useSearchParams()

  const [machines, setMachines] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')

  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortField, setSortField] = useState('machine_code')
  const [sortDirection, setSortDirection] = useState('asc')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const [modalOpen, setModalOpen] = useState(false)
  const [editingMachine, setEditingMachine] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const loadMachines = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page, page_size: pageSize }
      if (search.trim()) params.search = search.trim()
      if (categoryFilter !== 'All') params.machine_type = categoryFilter
      if (statusFilter !== 'All') params.operational_status = statusFilter
      const res = await getMachines(params)
      setMachines(res.items || [])
      setTotal(res.total || 0)
      setTotalPages(res.total_pages || 1)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load machines from MySQL.')
    } finally {
      setLoading(false)
    }
  }, [page, search, categoryFilter, statusFilter])

  useEffect(() => {
    loadMachines()
  }, [loadMachines])

  useEffect(() => {
    const q = searchParams.get('q')
    if (q !== null) setSearch(q)
    if (searchParams.get('add') === 'true') {
      openAddModal()
      searchParams.delete('add')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const openAddModal = () => {
    setEditingMachine(null)
    setFormData({
      ...EMPTY_FORM,
      machine_code: `MCH-${Math.floor(100 + Math.random() * 899)}`,
      installation_date: new Date().toISOString().slice(0, 10),
    })
    setFormErrors({})
    setActionError('')
    setModalOpen(true)
  }

  const openEditModal = (machine) => {
    setEditingMachine(machine)
    setFormData({
      machine_code: machine.machine_code,
      machine_name: machine.machine_name,
      machine_type: machine.machine_type,
      location: machine.location,
      installation_date: machine.installation_date,
      operational_status: machine.operational_status,
    })
    setFormErrors({})
    setActionError('')
    setModalOpen(true)
  }

  const validateForm = () => {
    const errors = {}
    if (formData.machine_code.trim().length < 2) {
      errors.machine_code = 'Machine code must be at least 2 characters.'
    }
    if (formData.machine_name.trim().length < 2) {
      errors.machine_name = 'Machine name must be at least 2 characters.'
    }
    if (formData.location.trim().length < 2) {
      errors.location = 'Location is required.'
    }
    if (!formData.installation_date) {
      errors.installation_date = 'Installation date is required.'
    }
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return
    setSaving(true)
    setActionError('')
    try {
      const payload = {
        machine_code: formData.machine_code.trim(),
        machine_name: formData.machine_name.trim(),
        machine_type: formData.machine_type,
        location: formData.location.trim(),
        installation_date: formData.installation_date,
        operational_status: formData.operational_status,
      }
      if (editingMachine) {
        await updateMachineApi(editingMachine.id, payload)
      } else {
        await createMachineApi(payload)
      }
      setModalOpen(false)
      await loadMachines()
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to save machine record.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setActionError('')
    try {
      await deleteMachineApi(deleteTarget.id)
      await loadMachines()
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to delete machine.')
    }
  }

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const sortedMachines = useMemo(() => {
    return [...machines].sort((a, b) => {
      const valA = String(a[sortField] ?? '')
      const valB = String(b[sortField] ?? '')
      return sortDirection === 'asc'
        ? valA.localeCompare(valB)
        : valB.localeCompare(valA)
    })
  }, [machines, sortField, sortDirection])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Machine Management"
        subtitle="Create, update, and monitor industrial equipment persisted in MySQL."
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Machine
          </button>
        }
      />

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {actionError}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search by code, name, category, or location..."
          className="w-full lg:w-80"
        />

        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val)
              setPage(1)
            }}
            options={[
              { value: 'All', label: 'All Categories' },
              ...CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />

          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val)
              setPage(1)
            }}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'healthy', label: 'Healthy' },
              { value: 'warning', label: 'Warning' },
              { value: 'critical', label: 'Critical' },
              { value: 'offline', label: 'Offline' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading machines from MySQL..." />
      ) : error ? (
        <ErrorState title="Unable to load machines" message={error} onRetry={loadMachines} />
      ) : sortedMachines.length === 0 ? (
        <EmptyState
          title="No machines found"
          description="Add a new machine or adjust your search and filter criteria."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Add First Machine
            </button>
          }
        />
      ) : (
        <>
          <MachineTable
            machines={sortedMachines}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            onEdit={openEditModal}
            onDelete={(m) => setDeleteTarget(m)}
            canDelete={isAdmin}
            compact={preferences.compactTables}
          />

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row text-xs text-slate-600">
            <p>
              Showing <span className="font-semibold text-slate-900">{sortedMachines.length}</span> of{' '}
              <span className="font-semibold text-slate-900">{total}</span> machines
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <span className="font-medium text-slate-700">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMachine ? `Edit Machine (${editingMachine.machine_code})` : 'Add New Machine'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {actionError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{actionError}</p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Machine Code *</label>
              <input
                type="text"
                value={formData.machine_code}
                onChange={(e) => setFormData({ ...formData, machine_code: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {formErrors.machine_code && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.machine_code}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Category *</label>
              <select
                value={formData.machine_type}
                onChange={(e) => setFormData({ ...formData, machine_type: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Machine Name *</label>
            <input
              type="text"
              value={formData.machine_name}
              onChange={(e) => setFormData({ ...formData, machine_name: e.target.value })}
              placeholder="e.g., CNC Milling Center A1"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {formErrors.machine_name && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.machine_name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Location *</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g., Plant A — Bay 1"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {formErrors.location && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.location}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Installation Date *</label>
              <input
                type="date"
                value={formData.installation_date}
                onChange={(e) => setFormData({ ...formData, installation_date: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {formErrors.installation_date && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.installation_date}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Operational Status</label>
            <select
              value={formData.operational_status}
              onChange={(e) => setFormData({ ...formData, operational_status: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="healthy">Healthy</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
              <option value="offline">Offline</option>
            </select>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingMachine ? 'Save Changes' : 'Create Machine'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Machine Record"
        message={`Permanently delete ${deleteTarget?.machine_name} (${deleteTarget?.machine_code}) and all its related telemetry from MySQL?`}
        confirmLabel="Delete Machine"
      />
    </div>
  )
}
