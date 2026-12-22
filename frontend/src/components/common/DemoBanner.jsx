import { Info } from 'lucide-react'

export default function DemoBanner({ title = 'Demonstration Data', message, tone = 'blue' }) {
  const styles =
    tone === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : 'border-blue-200 bg-blue-50 text-blue-900'

  const iconColor = tone === 'amber' ? 'text-amber-600' : 'text-blue-600'

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${styles}`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
      <div>
        <span className="font-semibold">{title}: </span>
        <span>{message}</span>
      </div>
    </div>
  )
}
