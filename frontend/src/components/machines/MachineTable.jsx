import { ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatusBadge from '../common/StatusBadge'

export default function MachineTable({
  machines,
  sortField,
  sortDirection,
  onSort,
  onEdit,
  onDelete,
  compact = false,
  showActions = true,
}) {
  const renderSortHeader = (field, label) => {
    if (!onSort) return label
    const active = sortField === field
    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        {label}
        <ArrowUpDown
          className={`h-3.5 w-3.5 ${
            active ? 'text-blue-600' : 'text-slate-400'
          }`}
        />
        {active && (
          <span className="text-[10px] text-blue-600">
            {sortDirection === 'asc' ? '↑' : '↓'}
          </span>
        )}
      </button>
    )
  }

  const cellPad = compact ? 'px-3 py-2.5' : 'px-4 py-3.5'

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className={cellPad}>{renderSortHeader('id', 'Machine ID')}</th>
            <th className={cellPad}>{renderSortHeader('name', 'Machine Name')}</th>
            <th className={cellPad}>Category</th>
            <th className={cellPad}>Location</th>
            <th className={cellPad}>{renderSortHeader('installDate', 'Installed')}</th>
            <th className={cellPad}>Status</th>
            <th className={cellPad}>{renderSortHeader('healthScore', 'Health')}</th>
            {showActions && <th className={`${cellPad} text-right`}>Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {machines.map((machine) => (
            <tr key={machine.id} className="transition hover:bg-slate-50/80">
              <td className={`${cellPad} font-mono text-xs font-semibold text-slate-700`}>
                {machine.id}
              </td>
              <td className={`${cellPad} font-medium text-slate-900`}>
                <Link
                  to={`/machines/${machine.id}`}
                  className="hover:text-blue-600 hover:underline"
                >
                  {machine.name}
                </Link>
              </td>
              <td className={`${cellPad} text-slate-600`}>{machine.category}</td>
              <td className={`${cellPad} text-slate-600`}>{machine.location}</td>
              <td className={`${cellPad} text-slate-500 text-xs`}>{machine.installDate}</td>
              <td className={cellPad}>
                <StatusBadge status={machine.status} />
              </td>
              <td className={cellPad}>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        machine.healthScore >= 80
                          ? 'bg-emerald-500'
                          : machine.healthScore >= 60
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${machine.healthScore}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {machine.healthScore}%
                  </span>
                </div>
              </td>
              {showActions && (
                <td className={`${cellPad} text-right`}>
                  <div className="inline-flex items-center justify-end gap-1">
                    <Link
                      to={`/machines/${machine.id}`}
                      title="View Details"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(machine)}
                        title="Edit Machine"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(machine)}
                        title="Delete Machine"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
