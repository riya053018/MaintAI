import { AlertCircle, CheckCircle2, Clock, Eye, Pencil, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import FilterDropdown from '../../components/common/FilterDropdown'
import Modal from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import SearchBar from '../../components/common/SearchBar'
import StatCard from '../../components/common/StatCard'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import {
  createMaintenanceRecordApi,
  getMachines,
  getMaintenanceRecords,
  updateMaintenanceRecordApi,
  updateMaintenanceStatusApi,
} from '../../services/api'

export default function MaintenancePage() {
  const [machines, setMachines] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')

  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [detailTask, setDetailTask] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    machine_id: '',
    issue_description: '',
    maintenance_type: 'corrective',
    priority: 'medium',
    assigned_to: '',
    due_date: '',
    status: 'pending',
  })
  const [errors, setErrors] = useState({})

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page: 1, page_size: 100 }
      if (statusFilter !== 'All') params.status = statusFilter
      if (priorityFilter !== 'All') params.priority = priorityFilter
      const [mRes, tRes] = await Promise.all([
        getMachines({ page: 1, page_size: 100 }),
        getMaintenanceRecords(params),
      ])
      const mItems = mRes.items || []
      setMachines(mItems)
      setTasks(tRes.items || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load maintenance records.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, priorityFilter])

  useEffect(() => {
    loadData()
  }, [loadData])

  const pendingCount = tasks.filter((t) => t.status === 'pending').length
  const highPriorityCount = tasks.filter((t) => t.priority === 'high' || t.priority === 'critical').length
  const completedCount = tasks.filter((t) => t.status === 'completed').length

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks.filter((t) => {
      if (!q) return true
      return (
        String(t.id).includes(q) ||
        String(t.machine_id).includes(q) ||
        (t.issue_description || '').toLowerCase().includes(q) ||
        (t.assigned_to || '').toLowerCase().includes(q)
      )
    })
  }, [tasks, search])

  const openCreateModal = () => {
    setEditingTask(null)
    setForm({
      machine_id: machines[0] ? String(machines[0].id) : '',
      issue_description: '',
      maintenance_type: 'corrective',
      priority: 'medium',
      assigned_to: '',
      due_date: new Date().toISOString().slice(0, 10),
      status: 'pending',
    })
    setErrors({})
    setActionError('')
    setFormModalOpen(true)
  }

  const openEditModal = (task) => {
    setEditingTask(task)
    setForm({
      machine_id: String(task.machine_id),
      issue_description: task.issue_description,
      maintenance_type: task.maintenance_type,
      priority: task.priority,
      assigned_to: task.assigned_to || '',
      due_date: task.due_date || '',
      status: task.status,
    })
    setErrors({})
    setActionError('')
    setFormModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.machine_id) errs.machine_id = 'Select a machine.'
    if (form.issue_description.trim().length < 3) errs.issue_description = 'Issue description is required.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setSaving(true)
    setActionError('')
    try {
      const payload = {
        machine_id: Number(form.machine_id),
        issue_description: form.issue_description.trim(),
        maintenance_type: form.maintenance_type,
        priority: form.priority,
        assigned_to: form.assigned_to.trim() || null,
        due_date: form.due_date || null,
        status: form.status,
      }
      if (editingTask) {
        await updateMaintenanceRecordApi(editingTask.id, payload)
      } else {
        await createMaintenanceRecordApi(payload)
      }
      setFormModalOpen(false)
      await loadData()
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to save maintenance task.')
    } finally {
      setSaving(false)
    }
  }

  const handleInlineStatus = async (task, newStatus) => {
    setActionError('')
    try {
      const updated = await updateMaintenanceStatusApi(task.id, newStatus)
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to update task status.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance Management"
        subtitle="Create, assign, and track equipment maintenance work orders in MySQL."
        actions={
          <button
            type="button"
            disabled={machines.length === 0}
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Task
          </button>
        }
      />

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Pending Tasks" value={pendingCount} subtitle="Awaiting action" icon={Clock} tone="amber" />
        <StatCard title="High-Priority Tasks" value={highPriorityCount} subtitle="High or critical" icon={AlertCircle} tone="red" />
        <StatCard title="Completed Tasks" value={completedCount} subtitle="Resolved in MySQL" icon={CheckCircle2} tone="green" />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search task ID, machine ID, issue, or technician..."
          className="w-full lg:w-80"
        />
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
          <FilterDropdown
            label="Priority"
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { value: 'All', label: 'All Priorities' },
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading maintenance records from MySQL..." />
      ) : error ? (
        <ErrorState title="Load Error" message={error} onRetry={loadData} />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          title="No maintenance tasks found"
          description="Create a maintenance work order for any registered machine."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Machine ID</th>
                <th className="px-4 py-3">Issue Description</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                    #{task.machine_id}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-slate-700">
                    {task.issue_description}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={task.priority} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {task.assigned_to || 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {task.due_date || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={task.status}
                      onChange={(e) => handleInlineStatus(task, e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailTask(task)}
                        title="View Task Details"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        title="Edit Task"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingTask ? `Edit Task #${editingTask.id}` : 'Create Maintenance Task'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {actionError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{actionError}</p>}
          <div>
            <label className="block text-xs font-medium text-slate-700">Machine *</label>
            <select
              value={form.machine_id}
              disabled={Boolean(editingTask)}
              onChange={(e) => setForm({ ...form, machine_id: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            >
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.machine_code} — {m.machine_name}
                </option>
              ))}
            </select>
            {errors.machine_id && <p className="mt-1 text-xs text-rose-600">{errors.machine_id}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Issue Description *</label>
            <textarea
              rows={3}
              value={form.issue_description}
              onChange={(e) => setForm({ ...form, issue_description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {errors.issue_description && <p className="mt-1 text-xs text-rose-600">{errors.issue_description}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Type</label>
              <select
                value={form.maintenance_type}
                onChange={(e) => setForm({ ...form, maintenance_type: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="preventive">Preventive</option>
                <option value="corrective">Corrective</option>
                <option value="predictive">Predictive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Assigned Technician</label>
              <input
                type="text"
                value={form.assigned_to}
                onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Due Date</label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setFormModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
              {saving ? 'Saving...' : editingTask ? 'Save Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={`Maintenance Task #${detailTask?.id || ''}`}
      >
        {detailTask && (
          <div className="space-y-3 text-xs text-slate-700">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-slate-900">Machine #{detailTask.machine_id}</span>
              <StatusBadge status={detailTask.status} />
            </div>
            <p className="rounded-lg bg-slate-50 p-3">{detailTask.issue_description}</p>
            <p><strong>Priority:</strong> {detailTask.priority}</p>
            <p><strong>Technician:</strong> {detailTask.assigned_to || 'Unassigned'}</p>
            <p><strong>Due Date:</strong> {detailTask.due_date || '—'}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
