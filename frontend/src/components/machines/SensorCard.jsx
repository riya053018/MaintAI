import StatusBadge from '../common/StatusBadge'

export default function SensorCard({
  label,
  value,
  unit,
  normalRange,
  isAbnormal = false,
  icon: Icon,
  simulatedNote,
}) {
  return (
    <div
      className={`rounded-xl border bg-white p-4 shadow-xs transition hover:shadow-sm ${
        isAbnormal ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {Icon && (
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                isAbnormal
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-blue-50 text-blue-600'
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-slate-600">{label}</p>
            {simulatedNote && (
              <span className="inline-block text-[10px] font-medium text-amber-700">
                {simulatedNote}
              </span>
            )}
          </div>
        </div>
        <StatusBadge
          status={isAbnormal ? 'Abnormal' : 'Normal'}
          variant={isAbnormal ? 'warning' : 'healthy'}
        />
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold text-slate-900">{value}</span>
        <span className="text-xs font-medium text-slate-500">{unit}</span>
      </div>

      {normalRange && (
        <p className="mt-1.5 text-[11px] text-slate-500">
          Nominal range: <span className="font-medium text-slate-700">{normalRange}</span>
        </p>
      )}
    </div>
  )
}
