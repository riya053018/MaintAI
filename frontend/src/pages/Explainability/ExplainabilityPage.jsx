import { BrainCircuit } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import ChartCard from '../../components/charts/ChartCard'
import DemoBanner from '../../components/common/DemoBanner'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'

const RESERVED_FEATURES = [
  { feature: 'Torque (Nm)', placeholder: 0 },
  { feature: 'Tool Wear (min)', placeholder: 0 },
  { feature: 'Process Temp (°C)', placeholder: 0 },
  { feature: 'Rotational Speed (RPM)', placeholder: 0 },
  { feature: 'Air Temp (°C)', placeholder: 0 },
]

export default function ExplainabilityPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Explainable AI (SHAP)"
        subtitle="Understand global and per-prediction feature attributions for industrial failure models."
        badge="SHAP Integration Pending"
      />

      <DemoBanner
        tone="amber"
        title="Awaiting Trained Model"
        message="Actual SHAP (SHapley Additive exPlanations) values will be computed and supplied by the trained ML backend in a later phase. No synthetic SHAP scores are invented here."
      />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">SHAP Overview</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Explainable AI ensures maintenance engineers can trust every alert. Once Phase 3 models are trained, MaintAI will display global feature importance across the fleet and local positive/negative SHAP force contributions for individual machine predictions.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Global Feature Importance (Reserved Layout)"
          subtitle="Mean |SHAP value| will populate after model training"
          badge="Awaiting Model"
        >
          <div className="h-64 w-full flex flex-col justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={RESERVED_FEATURES}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 40, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={130}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip />
                <Bar dataKey="placeholder" name="SHAP Importance (Pending)" fill="#cbd5e1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Individual Prediction Contribution Layout
            </h3>
            <StatusBadge status="Pending SHAP" variant="info" />
          </div>
          <p className="text-xs text-slate-600">
            Positive contributions (pushing toward failure risk) and negative contributions (pushing toward healthy operation) will render here per prediction.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-3.5">
              <p className="text-xs font-semibold text-rose-800">
                Positive Risk Drivers (+SHAP)
              </p>
              <p className="mt-1 text-xs text-rose-700">
                Pending trained model attribution
              </p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
              <p className="text-xs font-semibold text-emerald-800">
                Protective Factors (-SHAP)
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Pending trained model attribution
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Feature Contribution Table (Reserved)
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Feature Name</th>
                <th className="px-3 py-2.5">Direction</th>
                <th className="px-3 py-2.5">SHAP Value</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RESERVED_FEATURES.map((f) => (
                <tr key={f.feature}>
                  <td className="px-3 py-2.5 font-medium text-slate-800">{f.feature}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">—</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">Pending</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status="Awaiting Model" variant="info" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
