const VARIANT_STYLES = {
  healthy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  critical: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
}

const DOT_STYLES = {
  healthy: 'bg-emerald-500',
  warning: 'bg-amber-500',
  critical: 'bg-rose-500',
  info: 'bg-blue-500',
  neutral: 'bg-slate-400',
}

function inferVariant(status) {
  const s = String(status || '').toLowerCase()
  if (['healthy', 'normal', 'completed', 'resolved', 'connected', 'low'].includes(s)) {
    return 'healthy'
  }
  if (
    ['warning', 'medium', 'pending', 'acknowledged', 'investigating', 'in progress', 'not_configured', 'not configured', 'moderate'].includes(s)
  ) {
    return 'warning'
  }
  if (['critical', 'high', 'open', 'failed', 'abnormal', 'disconnected', 'declining'].includes(s)) {
    return 'critical'
  }
  if (['demo', 'preview', 'planned', 'stable'].includes(s)) {
    return 'info'
  }
  return 'neutral'
}

export default function StatusBadge({ status, variant, showDot = true, className = '' }) {
  const resolvedVariant = variant || inferVariant(status)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        VARIANT_STYLES[resolvedVariant] || VARIANT_STYLES.neutral
      } ${className}`}
    >
      {showDot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            DOT_STYLES[resolvedVariant] || DOT_STYLES.neutral
          }`}
        />
      )}
      {status}
    </span>
  )
}
