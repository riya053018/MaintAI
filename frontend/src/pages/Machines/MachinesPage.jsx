import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import DemoBanner from '../../components/common/DemoBanner'
import FilterDropdown from '../../components/common/FilterDropdown'
import Modal from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import SearchBar from '../../components/common/SearchBar'
import { EmptyState } from '../../components/common/States'
import MachineTable from '../../components/machines/MachineTable'
import { useAppState } from '../../context/AppStateContext'

const EMPTY_FORM = {
  id: '',
  name: '',
  category: 'CNC Machining',
  location: '',
  installDate: '',
  status: 'Healthy',
  healthScore: 90,
  manufacturer: '',
  model: '',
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
  const { machines, addMachine, updateMachine, deleteMachine, preferences } = useAppState()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortField, setSortField] = useState('id')
  const [sortDirection, setSortDirection] = useState('asc')
  const [page, setPage] = useState(1)
  const pageSize = 5

  const [modalOpen, setModalOpen] = useState(false)
  const [editingMachine, setEditingMachine] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)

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
      id: `MCH-${Math.floor(110 + Math.random() * 880)}`,
      installDate: new Date().toISOString().slice(0, 10),
    })
    setFormErrors({})
    setModalOpen(true)
  }

  const openEditModal = (machine) => {
    setEditingMachine(machine)
    setFormData({
      id: machine.id,
      name: machine.name,
      category: machine.category,
      location: machine.location,
      installDate: machine.installDate,
      status: machine.status,
      healthScore: machine.healthScore,
      manufacturer: machine.manufacturer || '',
      model: machine.model || '',
    })
    setFormErrors({})
    setModalOpen(true)
  }

  const validateForm = () => {
    const errors = {}
    if (!formData.id.trim()) errors.id = 'Machine ID is required.'
    if (!editingMachine && machines.some((m) => m.id.toLowerCase() === formData.id.trim().toLowerCase())) {
      errors.id = 'Machine ID already exists.'
    }
    if (!formData.name.trim()) errors.name = 'Machine name is required.'
    if (!formData.location.trim()) errors.location = 'Location is required.'
    if (!formData.installDate) errors.installDate = 'Installation date is required.'
    const score = Number(formData.healthScore)
    if (Number.isNaN(score) || score < 0 || score > 100) {
      errors.healthScore = 'Health score must be between 0 and 100.'
    }
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validateForm()) return

    const score = Number(formData.healthScore)
    const payload = {
      ...formData,
      id: formData.id.trim(),
      name: formData.name.trim(),
      location: formData.location.trim(),
      healthScore: score,
      riskPercent: Math.max(1, 100 - score),
      lastUpdated: 'Just now (Demo)',
      sensors: editingMachine?.sensors || {
        airTemp: 24.5,
        processTemp: 35.0,
        rotationalSpeed: 1500,
        torque: 38.0,
        toolWear: 30,
        vibration: 1.6,
      },
    }

    if (editingMachine) {
      updateMachine(payload)
    } else {
      addMachine(payload)
    }
    setModalOpen(false)
  }

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
    setPage(1)
  }

  const filteredMachines = useMemo(() => {
    const q = search.trim().toLowerCase()
    return machines
      .filter((m) => {
        const matchesSearch =
          !q ||
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
        const matchesCategory = categoryFilter === 'All' || m.category === categoryFilter
        const matchesStatus = statusFilter === 'All' || m.status === statusFilter
        return matchesSearch && matchesCategory && matchesStatus
      })
      .sort((a, b) => {
        const valA = a[sortField]
        const valB = b[sortField]
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortDirection === 'asc' ? valA - valB : valB - valA
        }
        return sortDirection === 'asc'
          ? String(valA).localeCompare(String(valB))
          : String(valB).localeCompare(String(valA))
      })
  }, [machines, search, categoryFilter, statusFilter, sortField, sortDirection])

  const totalPages = Math.max(1, Math.ceil(filteredMachines.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const paginatedMachines = filteredMachines.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Machine Management"
        subtitle="Manage industrial equipment inventory, health indicators, and asset metadata."
        badge="Session Demo State"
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

      <DemoBanner
        title="Frontend-Only Demonstration State"
        message="Adding, editing, or deleting machines updates in-memory browser state for this session only. Changes are not persisted to MySQL until backend CRUD APIs are implemented."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search by ID, name, category, or location..."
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
            label="Health"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val)
              setPage(1)
            }}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Healthy', label: 'Healthy' },
              { value: 'Warning', label: 'Warning' },
              { value: 'Critical', label: 'Critical' },
            ]}
          />
        </div>
      </div>

      {paginatedMachines.length === 0 ? (
        <EmptyState
          title="No matching machines"
          description="No demonstration machines match your current search or filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setCategoryFilter('All')
                setStatusFilter('All')
              }}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <MachineTable
            machines={paginatedMachines}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            onEdit={openEditModal}
            onDelete={(m) => setDeleteTarget(m)}
            compact={preferences.compactTables}
          />

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row text-xs text-slate-600">
            <p>
              Showing{' '}
              <span className="font-semibold text-slate-900">
                {(currentPage - 1) * pageSize + 1}
              </span>
              –
              <span className="font-semibold text-slate-900">
                {Math.min(currentPage * pageSize, filteredMachines.length)}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-slate-900">
                {filteredMachines.length}
              </span>{' '}
              machines
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <span className="font-medium text-slate-700">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage === totalPages}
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

      {/* Add / Edit Machine Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMachine ? `Edit Machine (${editingMachine.id})` : 'Add New Machine (Demo)'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Machine ID *
              </label>
              <input
                type="text"
                disabled={Boolean(editingMachine)}
                value={formData.id}
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
              />
              {formErrors.id && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.id}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Machine Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., CNC Milling Center B2"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Location *
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g., Plant A — Bay 2"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {formErrors.location && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.location}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Installation Date *
              </label>
              <input
                type="date"
                value={formData.installDate}
                onChange={(e) => setFormData({ ...formData, installDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {formErrors.installDate && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.installDate}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Current Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Healthy">Healthy</option>
                <option value="Warning">Warning</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Health Score (0–100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.healthScore}
                onChange={(e) => setFormData({ ...formData, healthScore: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {formErrors.healthScore && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.healthScore}</p>
              )}
            </div>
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
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              {editingMachine ? 'Save Changes (Demo)' : 'Add Machine (Demo)'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMachine(deleteTarget.id)}
        title="Delete Machine Record"
        message={`Remove ${deleteTarget?.name} (${deleteTarget?.id}) from the current demonstration session?`}
        confirmLabel="Delete Machine"
      />
    </div>
  )
}
