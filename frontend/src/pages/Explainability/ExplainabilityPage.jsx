import { BrainCircuit } from 'lucide-react'
import { useEffect, useState } from 'react'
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
import PageHeader from '../../components/common/PageHeader'
import { ErrorState, LoadingState } from '../../components/common/States'
import { getGlobalShapApi } from '../../services/api'

export default function ExplainabilityPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getGlobalShapApi()
      .then(setData)
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to load SHAP importance.')
      })
      .finally(() => setLoading(false))
  }, [])

  const features = data?.global_feature_importance || []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Explainable AI (SHAP)"
        subtitle="Global and local SHAP TreeExplainer attributions for the trained Phase 6 XGBoost failure model."
        badge="SHAP Connected"
      />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Global SHAP TreeExplainer Summary ({data?.model_name || 'XGBoost'})
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Computed across {data?.test_samples_evaluated ?? 2000} untouched AI4I 2020 test samples. For per-prediction local SHAP contributions, run any sensor snapshot on the Failure Prediction page.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading global SHAP feature importance..." />
      ) : error ? (
        <ErrorState title="SHAP Load Error" message={error} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard
            title="Global Feature Importance (Mean |SHAP|)"
            subtitle="Actual SHAP values from Phase 6 XGBoost"
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={features}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 40, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    width={150}
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <Tooltip />
                  <Bar dataKey="mean_abs_shap" name="Mean |SHAP Value|" fill="#2563eb" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              Global SHAP Feature Table
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Feature Name</th>
                    <th className="px-3 py-2.5 text-right">Mean |SHAP|</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {features.map((f) => (
                    <tr key={f.feature}>
                      <td className="px-3 py-2.5 font-medium text-slate-800">{f.feature}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-blue-700">
                        {f.mean_abs_shap.toFixed(6)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
