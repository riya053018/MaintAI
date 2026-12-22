import { AlertCircle, CheckCircle2, Clock, Eye, Pencil, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import DemoBanner from '../../components/common/DemoBanner'
import FilterDropdown from '../../components/common/FilterDropdown'
import Modal from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import SearchBar from '../../components/common/SearchBar'
import StatCard from '../../components/common/StatCard'
import { EmptyState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import { useAppState } from '../../context/AppStateContext'

export default function MaintenancePage() {
  const { machines, maintenanceTasks, addMaintenanceTask, updateMaintenanceTask } = useAppState()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')

  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [detailTask, setDetailTask] = useState(null)
  const [form, setForm] = useState({
    machineId: machines[0]?.id || 'MCH-101',
    issue: '',
    priority: 'Medium',
    technician: '',
    dueDate: '',
    status: 'Pending',
  })
  const [errors, setErrors] = useState({})

  const pendingCount = maintenanceTasks.filter((t) => t.status === 'Pending').length
  const highPriorityCount = maintenanceTasks.filter((t) => t.priority === 'High').length
  const completedCount = maintenanceTasks.filter((t) => t.status === 'Completed').length

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return maintenanceTasks.filter((t) => {
      const matchesSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.machineId.toLowerCase().includes(q) ||
        t.machineName.toLowerCase().includes(q) ||
        t.issue.toLowerCase().includes(q) ||
        t.technician.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'All' || t.status === statusFilter
      const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [maintenanceTasks, search, statusFilter, priorityFilter])

  const openCreateModal = () => {
    setEditingTask(null)
    setForm({
      machineId: machines[0]?.id || 'MCH-101',
      issue: '',
      priority: 'Medium',
      technician: '',
      dueDate: new Date().toISOString().slice(0, 10),
      status: 'Pending',
    })
    setErrors({})
    setFormModalOpen(true)
  }

  const openEditModal = (task) => {
    setEditingTask(task)
    setForm({
      machineId: task.machineId,
      issue: task.issue,
      priority: task.priority,
      technician: task.technician,
      dueDate: task.dueDate,
      status: task.status,
    })
    setErrors({})
    setFormModalOpen(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.issue.trim()) errs.issue = 'Issue description is required.'
    if (!form.technician.trim()) errs.technician = 'Assigned technician is required.'
    if (!form.dueDate) errs.dueDate = 'Due date is required.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    const machine = machines.find((m) => m.id === form.machineId)
    const payload = {
      id: editingTask ? editingTask.id : `MNT-${Math.floor(305 + Math.random() * 600)}`,
      machineId: form.machineId,
      machineName: machine?.name || form.machineId,
      issue: form.issue.trim(),
      priority: form.priority,
      technician: form.technician.trim(),
      dueDate: form.dueDate,
      status: form.status,
    }

    if (editingTask) {
      updateMaintenanceTask(payload)
    } else {
      addMaintenanceTask(payload)
    }
    setFormModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance Management"
        subtitle="Track work orders, technician assignments, and equipment servicing status."
        badge="Session Demo State"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Task
          </button>
        }
      />

      <DemoBanner
        title="Frontend-Only Demonstration State"
        message="Work orders created or updated here are stored in browser session state for UI demonstration only."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Pending Tasks"
          value={pendingCount}
          subtitle="Awaiting technician action"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="High-Priority Tasks"
          value={highPriorityCount}
          subtitle="Urgent inspection required"
          icon={AlertCircle}
          tone="red"
        />
        <StatCard
          title="Completed Tasks"
          value={completedCount}
          subtitle="Resolved in demo records"
          icon={CheckCircle2}
          tone="green"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search task ID, machine, issue, or technician..."
          className="w-full lg:w-80"
        />
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Pending', label: 'Pending' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />
          <FilterDropdown
            label="Priority"
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { value: 'All', label: 'All Priorities' },
              { value: 'High', label: 'High' },
              { value: 'Medium', label: 'Medium' },
              { value: 'Low', label: 'Low' },
            ]}
          />
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState title="No maintenance tasks match" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Machine</th>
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
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold text-slate-800">{task.machineId}</p>
                    <p className="text-xs text-slate-500">{task.machineName}</p>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-slate-700">{task.issue}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={task.priority} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{task.technician}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{task.dueDate}</td>
                  <td className="px-4 py-3">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        updateMaintenanceTask({ ...task, status: e.target.value })
                      }
                      aria-label={`Change status for ${task.id}`}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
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

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingTask ? `Edit Task (${editingTask.id})` : 'Create Maintenance Task (Demo)'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Machine</label>
            <select
              value={form.machineId}
              onChange={(e) => setForm({ ...form, machineId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} — {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Issue Description *
            </label>
            <textarea
              rows={3}
              value={form.issue}
              onChange={(e) => setForm({ ...form, issue: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Describe the maintenance issue..."
            />
            {errors.issue && <p className="mt-1 text-xs text-rose-600">{errors.issue}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Assigned Technician *
              </label>
              <input
                type="text"
                value={form.technician}
                onChange={(e) => setForm({ ...form, technician: e.target.value })}
                placeholder="e.g., A. Sharma"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.technician && (
                <p className="mt-1 text-xs text-rose-600">{errors.technician}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Due Date *</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.dueDate && <p className="mt-1 text-xs text-rose-600">{errors.dueDate}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              {editingTask ? 'Save Task (Demo)' : 'Create Task (Demo)'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Task Details Modal */}
      <Modal
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={`Maintenance Task ${detailTask?.id || ''}`}
      >
        {detailTask && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-slate-700">
                {detailTask.machineId} · {detailTask.machineName}
              </span>
              <StatusBadge status={detailTask.status} />
            </div>
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              {detailTask.issue}
            </p>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-500">Priority</span>
                <div className="mt-1">
                  <StatusBadge status={detailTask.priority} showDot={false} />
                </div>
              </div>
              <div>
                <span className="text-slate-500">Technician</span>
                <p className="mt-1 font-medium text-slate-900">{detailTask.technician}</p>
              </div>
              <div>
                <span className="text-slate-500">Due Date</span>
                <p className="mt-1 font-medium text-slate-900">{detailTask.dueDate}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
